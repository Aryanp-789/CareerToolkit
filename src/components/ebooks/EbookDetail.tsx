"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import type { EbookLibraryItem } from "@/lib/ebooks/catalog";
import { EbookAccessButton } from "@/components/ebooks/EbookAccessButton";
import { useEbookCheckout } from "@/components/ebooks/useEbookCheckout";

export function EbookDetail({
  ebook,
  isAuthenticated,
  wikiMaterial,
}: {
  ebook: EbookLibraryItem & { hasAccess: boolean };
  isAuthenticated: boolean;
  wikiMaterial?: ReactNode;
}) {
  const { checkoutScript, checkoutReady, activeEbookId, message, purchase } = useEbookCheckout();

  return (
    <main className="container section">
      {checkoutScript}
      <Link href="/ebooks" className="muted">← Back to ebook library</Link>
      <article className="ebook-detail">
        <div className="ebook-detail-cover">
          {ebook.coverUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={ebook.coverUrl} alt={`${ebook.title} cover`} className="ebook-cover" />
          ) : (
            <div className="ebook-cover ebook-cover-placeholder" aria-hidden="true">CareerToolkit</div>
          )}
        </div>
        <div className="ebook-detail-content">
          <div className="ebook-card-meta">
            {ebook.categoryName ? <span className="tag">{ebook.categoryName}</span> : <span className="tag">Uncategorized</span>}
            <span className={`tag ${ebook.accessLevel === "free" ? "tag-free" : "tag-restricted"}`}>
              {ebook.accessLevel === "free" ? "Free" : "Restricted"}
            </span>
          </div>
          <span className="eyebrow">CareerToolkit learning resource</span>
          <h1>{ebook.title}</h1>
          <p className="muted">{ebook.author ? `By ${ebook.author}` : "Author not listed"}</p>
          <p>{ebook.description || "A practical guide for your learning journey."}</p>
          {ebook.learningOutcomes.length ? (
            <section className="ebook-learning-outcomes" aria-labelledby="ebook-outcomes-title">
              <h2 id="ebook-outcomes-title">What you will learn</h2>
              <ul>
                {ebook.learningOutcomes.map((outcome, index) => <li key={`${index}-${outcome}`}>{outcome}</li>)}
              </ul>
            </section>
          ) : null}
          <div className="ebook-detail-access">
            <EbookAccessButton
              ebook={ebook}
              isAuthenticated={isAuthenticated}
              checkoutReady={checkoutReady}
              activeEbookId={activeEbookId}
              purchase={purchase}
            />
            {ebook.accessLevel === "restricted" && !ebook.hasAccess
              ? <p className="muted">One-time access: ₹{(ebook.pricePaise / 100).toFixed(0)}</p>
              : null}
          </div>
          {message ? <p className="notice" role="status">{message}</p> : null}
        </div>
      </article>
      {wikiMaterial}
    </main>
  );
}
