import type { Metadata } from "next";
import { EbookLibrary } from "@/components/ebooks/EbookLibrary";
import { WikiLearningLibrary } from "@/components/ebooks/WikiLearningLibrary";
import { getUserContext } from "@/lib/auth/authorization";
import { loadPublishedEbookCatalog } from "@/lib/ebooks/catalog";
import { loadWikiLearningLibrary } from "@/lib/ebooks/wiki-catalog";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Ebook Learning Library | CareerToolkit",
  description: "Explore practical technology, software engineering, business, and career learning resources.",
};

export default async function EbooksPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string | string[] }>;
}) {
  const query = await searchParams;
  const identity = await getUserContext();
  const supabase = identity.authenticated ? identity.context.supabase : await createClient();
  const [catalog, wikiLibrary] = await Promise.all([
    loadPublishedEbookCatalog(supabase),
    loadWikiLearningLibrary(supabase),
  ]);

  const [ordersResult, profileResult] = identity.authenticated
    ? await Promise.all([
      supabase.from("ebook_orders").select("ebook_id").eq("status", "paid"),
      supabase.from("profiles").select("role").eq("id", identity.context.user.id).maybeSingle(),
    ])
    : [{ data: [], error: null }, { data: null, error: null }];

  const initialSearch = Array.isArray(query.search) ? query.search[0] ?? "" : query.search ?? "";
  if (ordersResult.error) {
    console.error("[ebooks:library] Entitlement query failed", { code: ordersResult.error.code });
    throw new Error("Unable to load ebook access.");
  }
  if (profileResult.error) {
    console.error("[ebooks:library] Profile role query failed", { code: profileResult.error.code });
    throw new Error("Unable to verify ebook access.");
  }

  const paidEbookIds = new Set(ordersResult.data.map((order) => order.ebook_id));
  const isAdmin = profileResult.data?.role === "admin";
  const ebooks = catalog.ebooks.map((ebook) => ({
    ...ebook,
    hasAccess: ebook.accessLevel === "free" || isAdmin || paidEbookIds.has(ebook.id),
  }));

  return (
    <main className="container section">
      <EbookLibrary
        ebooks={ebooks}
        categories={catalog.categories}
        isAuthenticated={identity.authenticated}
        initialSearch={initialSearch}
      />
      <WikiLearningLibrary
        resources={wikiLibrary.resources}
        categories={wikiLibrary.categories}
        syncedAt={wikiLibrary.syncedAt}
        migrationRequired={wikiLibrary.migrationRequired}
        initialSearch={initialSearch}
      />
    </main>
  );
}
