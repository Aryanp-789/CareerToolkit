import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getUserContext } from "@/lib/auth/authorization";
import { createAdminClient } from "@/lib/supabase/admin";
import { getRazorpay } from "@/lib/razorpay";

const verificationSchema = z.object({
  razorpay_order_id: z.string().min(1).max(64),
  razorpay_payment_id: z.string().min(1).max(64),
  razorpay_signature: z.string().regex(/^[a-f0-9]{64}$/i),
});

export async function POST(request: NextRequest) {
  const identity = await getUserContext();
  if (!identity.authenticated) return NextResponse.json({ error: "Sign in to verify this purchase." }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid payment verification request." }, { status: 400 });
  }
  const parsed = verificationSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid payment verification request." }, { status: 400 });

  const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = parsed.data;
  const { supabase, user } = identity.context;
  const { data: order, error: orderError } = await supabase
    .from("ebook_orders")
    .select("id,amount_paise,currency,status")
    .eq("provider_order_id", orderId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (orderError) {
    console.error("[ebooks:verify] Order lookup failed", { code: orderError.code });
    return NextResponse.json({ error: "Unable to verify this purchase." }, { status: 500 });
  }
  if (!order) return NextResponse.json({ error: "Purchase order not found." }, { status: 404 });
  if (order.status === "paid") return NextResponse.json({ verified: true, paid: true });

  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) return NextResponse.json({ error: "Payment verification is not configured." }, { status: 503 });
  const expected = createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest();
  const received = Buffer.from(signature, "hex");
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) {
    return NextResponse.json({ error: "Payment signature is invalid." }, { status: 400 });
  }

  let payment;
  try {
    payment = await getRazorpay().payments.fetch(paymentId);
  } catch (error) {
    console.error("[ebooks:verify] Provider payment lookup failed", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
    return NextResponse.json({ error: "Unable to confirm payment status yet." }, { status: 502 });
  }

  if (payment.order_id !== orderId || payment.amount !== order.amount_paise || payment.currency !== order.currency) {
    return NextResponse.json({ error: "Payment details do not match this order." }, { status: 400 });
  }
  if (payment.status !== "captured") {
    return NextResponse.json({ verified: true, paid: false, message: "Payment is still processing." }, { status: 202 });
  }

  let adminClient;
  try {
    adminClient = createAdminClient();
  } catch {
    return NextResponse.json({ error: "Purchase fulfillment is not configured on the server." }, { status: 503 });
  }

  const { data: fulfilledOrder, error: fulfillmentError } = await adminClient.rpc("confirm_ebook_order_payment", {
    p_provider_order_id: orderId,
    p_provider_payment_id: paymentId,
    p_amount_paise: payment.amount,
    p_currency: payment.currency,
    p_event_id: null,
    p_event_type: "checkout.verify",
  });
  if (fulfillmentError || !fulfilledOrder) {
    console.error("[ebooks:verify] Entitlement update failed", { code: fulfillmentError?.code });
    return NextResponse.json({ error: "Payment was received, but access is still being confirmed." }, { status: 502 });
  }

  return NextResponse.json({ verified: true, paid: true });
}
