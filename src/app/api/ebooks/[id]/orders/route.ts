import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getUserContext } from "@/lib/auth/authorization";
import { createAdminClient } from "@/lib/supabase/admin";
import { getRazorpay } from "@/lib/razorpay";

const paramsSchema = z.object({ id: z.string().uuid() });

export async function POST(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const identity = await getUserContext();
  if (!identity.authenticated) return NextResponse.json({ error: "Sign in to purchase this ebook." }, { status: 401 });

  const parsedParams = paramsSchema.safeParse(await params);
  if (!parsedParams.success) return NextResponse.json({ error: "Ebook not found." }, { status: 404 });

  const { supabase, user } = identity.context;
  const { data: ebook, error: ebookError } = await supabase
    .from("ebooks")
    .select("id,title,price_paise,access_level,published")
    .eq("id", parsedParams.data.id)
    .eq("published", true)
    .maybeSingle();
  if (ebookError) {
    console.error("[ebooks:order] Ebook lookup failed", { code: ebookError.code });
    return NextResponse.json({ error: "Unable to load this ebook." }, { status: 500 });
  }
  if (!ebook) return NextResponse.json({ error: "Ebook is not available." }, { status: 404 });
  if (ebook.access_level !== "restricted" || ebook.price_paise <= 0) {
    return NextResponse.json({ error: "This ebook does not require a purchase." }, { status: 400 });
  }

  const { data: priorOrders, error: orderLookupError } = await supabase
    .from("ebook_orders")
    .select("id")
    .eq("ebook_id", ebook.id)
    .eq("status", "paid")
    .limit(1);
  if (orderLookupError) {
    console.error("[ebooks:order] Entitlement lookup failed", { code: orderLookupError.code });
    return NextResponse.json({ error: "Unable to verify ebook access." }, { status: 500 });
  }
  if (priorOrders?.length) return NextResponse.json({ error: "You already have access to this ebook." }, { status: 409 });

  let adminClient;
  try {
    adminClient = createAdminClient();
  } catch {
    return NextResponse.json({ error: "Ebook purchases are not configured on the server." }, { status: 503 });
  }

  const ebookOrderId = randomUUID();
  const receipt = `ct-${ebookOrderId}`;
  const { error: insertError } = await adminClient.from("ebook_orders").insert({
    id: ebookOrderId,
    user_id: user.id,
    ebook_id: ebook.id,
    amount_paise: ebook.price_paise,
    currency: "INR",
    status: "pending",
  });
  if (insertError) {
    console.error("[ebooks:order] Pending order insert failed", { code: insertError.code });
    return NextResponse.json({ error: "Unable to start this purchase." }, { status: 500 });
  }

  try {
    const razorpayOrder = await getRazorpay().orders.create({
      amount: ebook.price_paise,
      currency: "INR",
      receipt,
      notes: { ebookOrderId },
    });

    const { error: updateError } = await adminClient
      .from("ebook_orders")
      .update({ provider_order_id: razorpayOrder.id, updated_at: new Date().toISOString() })
      .eq("id", ebookOrderId)
      .eq("status", "pending");
    if (updateError) throw new Error("Unable to persist the payment order.");

    const { error: paymentInsertError } = await adminClient.from("payments").insert({
      user_id: user.id,
      provider: "razorpay",
      provider_order_id: razorpayOrder.id,
      amount_paise: ebook.price_paise,
      currency: "INR",
      status: "created",
      related_type: "ebook_order",
      related_id: ebookOrderId,
    });
    if (paymentInsertError) throw new Error("Unable to persist the payment record.");

    return NextResponse.json({
      orderId: razorpayOrder.id,
      amount: ebook.price_paise,
      currency: "INR",
      keyId: process.env.RAZORPAY_KEY_ID,
      name: ebook.title,
      ebookOrderId,
    });
  } catch (error) {
    await adminClient
      .from("ebook_orders")
      .update({ status: "failed", updated_at: new Date().toISOString() })
      .eq("id", ebookOrderId)
      .eq("status", "pending");
    console.error("[ebooks:order] Payment order setup failed", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
    return NextResponse.json({ error: "Unable to start this purchase. Please try again later." }, { status: 502 });
  }
}
