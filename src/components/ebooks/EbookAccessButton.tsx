"use client";

import Link from "next/link";
import type { EbookLibraryItem } from "@/lib/ebooks/catalog";

type AccessButtonItem = Pick<EbookLibraryItem, "id" | "title" | "accessLevel" | "pricePaise"> & {
  hasAccess: boolean;
};

export function EbookAccessButton({
  ebook,
  isAuthenticated,
  checkoutReady,
  activeEbookId,
  purchase,
}: {
  ebook: AccessButtonItem;
  isAuthenticated: boolean;
  checkoutReady: boolean;
  activeEbookId: string | null;
  purchase: (ebook: { id: string; title: string }) => void;
}) {
  if (ebook.hasAccess) {
    return isAuthenticated
      ? <a className="btn" href={`/api/ebooks/${ebook.id}/download`}>Download PDF</a>
      : <Link className="btn" href="/login">Sign in to download</Link>;
  }
  if (!isAuthenticated) return <Link className="btn" href="/login">Sign in to unlock</Link>;

  return (
    <button
      className="btn"
      type="button"
      disabled={activeEbookId !== null || !checkoutReady}
      onClick={() => purchase({ id: ebook.id, title: ebook.title })}
    >
      {activeEbookId === ebook.id
        ? "Opening secure checkout..."
        : !checkoutReady
          ? "Checkout loading..."
          : `Unlock for ₹${(ebook.pricePaise / 100).toFixed(0)}`}
    </button>
  );
}
