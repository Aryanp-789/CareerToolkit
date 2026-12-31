import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";

const webhookSchema = z.object({
  event: z.string(),
  payload: z.object({
    payment: z.object({
      entity: z.object({
        id: z.string(),
        order_id: z.string(),
        amount: z.number().int().positive(),
        currency: z.string(),
        status: z.string(),
      }),
    }).optional(),
  }).optional(),
});

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature") ?? "";
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ error: "Webhook verification is not configured." }, { status: 503 });

  const expected = createHmac("sha256", secret).update(rawBody).digest();
  let received: Buffer;
  try {
    received = Buffer.from(signature, "hex");
  } catch {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 400 });
  }
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid webhook payload." }, { status: 400 });
  }
  const parsed = webhookSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid webhook payload." }, { status: 400 });

  const { event, payload } = parsed.data;
  if (event !== "payment.captured" && event !== "order.paid") {
    return NextResponse.json({ received: true, processed: false });
  }
  const payment = payload?.payment?.entity;
  if (!payment || payment.status !== "captured") {
    return NextResponse.json({ received: true, processed: false });
  }

  const eventId = request.headers.get("x-razorpay-event-id")
    ?? createHash("sha256").update(rawBody).digest("hex");
  try {
    const adminClient = createAdminClient();
    const { data: ebookOrder, error: orderLookupError } = await adminClient
      .from("ebook_orders")
      .select("id")
      .eq("provider_order_id", payment.order_id)
      .maybeSingle();
    if (orderLookupError) {
      console.error("[razorpay:webhook] Ebook order lookup failed", { code: orderLookupError.code });
      return NextResponse.json({ error: "Payment event could not be processed." }, { status: 500 });
    }
    if (!ebookOrder) return NextResponse.json({ received: true, processed: false });

    const { error } = await adminClient.rpc("confirm_ebook_order_payment", {
      p_provider_order_id: payment.order_id,
      p_provider_payment_id: payment.id,
      p_amount_paise: payment.amount,
      p_currency: payment.currency,
      p_event_id: eventId,
      p_event_type: event,
    });
    if (error) {
      console.error("[razorpay:webhook] Ebook payment fulfillment failed", { code: error.code });
      return NextResponse.json({ error: "Payment event could not be processed." }, { status: 500 });
    }
  } catch (error) {
    console.error("[razorpay:webhook] Server-side payment processing is unavailable", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
    return NextResponse.json({ error: "Payment event could not be processed." }, { status: 503 });
  }

  return NextResponse.json({ received: true, processed: true });
}
