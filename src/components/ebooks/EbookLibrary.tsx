"use client";

import Script from "next/script";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

type EbookCardData = {
  id: string;
  title: string;
  description: string;
  pricePaise: number;
  accessLevel: "free" | "restricted";
  category: string;
  coverUrl: string | null;
  hasAccess: boolean;
};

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

export function EbookLibrary({ ebooks, categories }: { ebooks: EbookCardData[]; categories: string[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [checkoutReady, setCheckoutReady] = useState(false);
  const [activeEbookId, setActiveEbookId] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  const visibleEbooks = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return ebooks.filter((ebook) => {
      const matchesQuery =
        !normalizedQuery ||
        ebook.title.toLowerCase().includes(normalizedQuery) ||
        ebook.description.toLowerCase().includes(normalizedQuery);
      return matchesQuery && (!category || ebook.category === category);
    });
  }, [ebooks, query, category]);

  async function purchase(ebook: EbookCardData) {
    if (!checkoutReady || !window.Razorpay) {
      setMessage("Secure checkout is still loading. Please wait a moment.");
      return;
    }

    setActiveEbookId(ebook.id);
    setMessage("");
    try {
      const orderResponse = await fetch(`/api/ebooks/${ebook.id}/orders`, { method: "POST" });
      const order = await orderResponse.json();
      if (!orderResponse.ok) throw new Error(order.error ?? "Unable to start checkout.");

      const checkout = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: "CareerToolkit",
        description: ebook.title,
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
  }

  return (
    <section className="ebook-library" aria-labelledby="ebook-library-title">
      <Script
        src="https://checkout.razorpay.com/v1/checkout.js"
        strategy="lazyOnload"
        onReady={() => setCheckoutReady(true)}
        onError={() => setMessage("Secure checkout could not load. Try again later.")}
      />
      <div className="ebook-library-heading">
        <div>
          <span className="eyebrow">Career resources</span>
          <h2 id="ebook-library-title">Ebook library</h2>
        </div>
        <div className="ebook-library-filters">
          <label>
            <span className="sr-only">Search ebooks</span>
            <input
              type="search"
              placeholder="Search ebooks"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          <label>
            <span className="sr-only">Filter by category</span>
            <select value={category} onChange={(event) => setCategory(event.target.value)}>
              <option value="">All categories</option>
              {categories.map((name) => <option key={name} value={name}>{name}</option>)}
            </select>
          </label>
        </div>
      </div>
      {message ? <p className="notice" role="status">{message}</p> : null}
      <div className="ebook-grid">
        {visibleEbooks.map((ebook) => (
          <article className="card ebook-card" key={ebook.id}>
            {ebook.coverUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={ebook.coverUrl} alt="" className="ebook-cover" />
            ) : <div className="ebook-cover ebook-cover-placeholder" aria-hidden="true">CareerToolkit</div>}
            <div className="ebook-card-meta">
              <span className="tag">{ebook.category}</span>
              <span className={`tag ${ebook.accessLevel === "free" ? "tag-free" : "tag-restricted"}`}>
                {ebook.accessLevel === "free" ? "Free" : "Restricted"}
              </span>
            </div>
            <h3>{ebook.title}</h3>
            <p className="muted">{ebook.description || "A practical guide for your career journey."}</p>
            <details>
              <summary>Details and access</summary>
              <p>{ebook.accessLevel === "free"
                ? "This published ebook is free to download."
                : ebook.hasAccess
                  ? "Your purchase grants access to this ebook."
                  : `Purchase for ₹${(ebook.pricePaise / 100).toFixed(0)} to unlock the download.`}</p>
            </details>
            {ebook.hasAccess ? (
              <a className="btn" href={`/api/ebooks/${ebook.id}/download`}>Download PDF</a>
            ) : (
              <button
                className="btn"
                type="button"
                disabled={activeEbookId !== null || !checkoutReady}
                onClick={() => void purchase(ebook)}
              >
                {activeEbookId === ebook.id
                  ? "Opening secure checkout..."
                  : !checkoutReady
                    ? "Checkout loading..."
                    : `Unlock for ₹${(ebook.pricePaise / 100).toFixed(0)}`}
              </button>
            )}
          </article>
        ))}
        {!visibleEbooks.length ? <p className="muted">No published ebooks match your search.</p> : null}
      </div>
    </section>
  );
}
