"use client";

import Script from "next/script";
import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";

type CheckoutResult = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

type CheckoutOptions = {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  handler: (result: CheckoutResult) => void | Promise<void>;
  modal: { ondismiss: () => void };
};

declare global {
  interface Window {
    Razorpay?: new (options: CheckoutOptions) => { open: () => void };
  }
}

export function useEbookCheckout() {
  const router = useRouter();
  const [checkoutReady, setCheckoutReady] = useState(false);
  const [activeEbookId, setActiveEbookId] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  const purchase = useCallback(async ({ id, title }: { id: string; title: string }) => {
    if (!checkoutReady || !window.Razorpay) {
      setMessage("Secure checkout is still loading. Please wait a moment.");
      return;
    }

    setActiveEbookId(id);
    setMessage("");
    try {
      const orderResponse = await fetch(`/api/ebooks/${id}/orders`, { method: "POST" });
      const order = await orderResponse.json();
      if (!orderResponse.ok) throw new Error(order.error ?? "Unable to start checkout.");

      const checkout = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: "CareerToolkit",
        description: title,
        order_id: order.orderId,
        handler: async (result) => {
          setMessage("Verifying payment...");
          try {
            const verifyResponse = await fetch("/api/ebooks/orders/verify", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify(result),
            });
            const verification = await verifyResponse.json();
            if (!verifyResponse.ok) throw new Error(verification.error ?? "Unable to verify payment.");
            if (!verification.paid) {
              setMessage("Payment is processing. Your library will update after confirmation.");
              return;
            }
            setMessage("Payment confirmed. Your ebook is now available.");
            router.refresh();
          } catch (error) {
            setMessage(error instanceof Error ? error.message : "Unable to verify payment.");
          } finally {
            setActiveEbookId(null);
          }
        },
        modal: {
          ondismiss: () => {
            setActiveEbookId(null);
            setMessage("Checkout was closed. You can try again when ready.");
          },
        },
      });
      checkout.open();
    } catch (error) {
      setActiveEbookId(null);
      setMessage(error instanceof Error ? error.message : "Unable to start checkout.");
    }
  }, [checkoutReady, router]);

  const checkoutScript = (
    <Script
      id="razorpay-checkout"
      src="https://checkout.razorpay.com/v1/checkout.js"
      strategy="lazyOnload"
      onReady={() => setCheckoutReady(true)}
      onError={() => setMessage("Secure checkout could not load. Try again later.")}
    />
  );

  return { checkoutScript, checkoutReady, activeEbookId, message, purchase };
}
