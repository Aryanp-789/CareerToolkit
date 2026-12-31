import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EbookDetail } from "@/components/ebooks/EbookDetail";
import { getUserContext } from "@/lib/auth/authorization";
import { loadPublishedEbookCatalog } from "@/lib/ebooks/catalog";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Ebook details | CareerToolkit" };

export default async function EbookDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const identity = await getUserContext();
  const supabase = identity.authenticated ? identity.context.supabase : await createClient();
  const catalog = await loadPublishedEbookCatalog(supabase);
  const ebook = catalog.ebooks.find((item) => item.id === id);
  if (!ebook) notFound();

  let hasEntitlement = false;
  if (identity.authenticated) {
    const [ordersResult, profileResult] = await Promise.all([
      supabase
        .from("ebook_orders")
        .select("id")
        .eq("ebook_id", ebook.id)
        .eq("status", "paid")
        .limit(1),
      supabase.from("profiles").select("role").eq("id", identity.context.user.id).maybeSingle(),
    ]);

    if (ordersResult.error) {
      console.error("[ebooks:detail] Entitlement query failed", { code: ordersResult.error.code });
      throw new Error("Unable to load ebook access.");
    }
    if (profileResult.error) {
      console.error("[ebooks:detail] Profile role query failed", { code: profileResult.error.code });
      throw new Error("Unable to verify ebook access.");
    }
    hasEntitlement = profileResult.data?.role === "admin" || Boolean(ordersResult.data?.length);
  }

  return (
    <EbookDetail
      ebook={{
        ...ebook,
        hasAccess: ebook.accessLevel === "free" || hasEntitlement,
      }}
      isAuthenticated={identity.authenticated}
    />
  );
}
