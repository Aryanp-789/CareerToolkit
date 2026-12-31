import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EbookDetail } from "@/components/ebooks/EbookDetail";
import { WikiMarkdown } from "@/components/ebooks/WikiMarkdown";
import { getUserContext } from "@/lib/auth/authorization";
import { loadPublishedEbookCatalog } from "@/lib/ebooks/catalog";
import { loadWikiEbookContent } from "@/lib/ebooks/wiki-catalog";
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

  const wikiContent = ebook.accessLevel === "free"
    ? await loadWikiEbookContent(supabase, ebook.id)
    : null;
  const wikiMaterial = wikiContent ? (
    <section className="wiki-ebook-material" aria-labelledby="wiki-material-title">
      <h2 id="wiki-material-title">Learning material from the Wiki</h2>
      {wikiContent.article ? (
        <article className="wiki-chapter">
          <h3>{wikiContent.article.title}</h3>
          <WikiMarkdown content={wikiContent.article.bodyMarkdown} title={wikiContent.article.title} />
        </article>
      ) : null}
      {wikiContent.chapters.length ? (
        <>
          <nav className="wiki-chapter-nav" aria-label="Ebook chapters">
            <h3>Chapters</h3>
            <ol>
              {wikiContent.chapters.map((chapter) => (
                <li key={chapter.wikiPath}>
                  <a href={`#wiki-chapter-${chapter.chapterOrder}`}>{chapter.title}</a>
                </li>
              ))}
            </ol>
          </nav>
          {wikiContent.chapters.map((chapter) => (
            <article
              className="wiki-chapter"
              id={`wiki-chapter-${chapter.chapterOrder}`}
              key={chapter.wikiPath}
            >
              <h3>{chapter.title}</h3>
              <WikiMarkdown content={chapter.bodyMarkdown} title={chapter.title} />
            </article>
          ))}
        </>
      ) : null}
    </section>
  ) : null;

  return (
    <EbookDetail
      ebook={{
        ...ebook,
        hasAccess: ebook.accessLevel === "free" || hasEntitlement,
      }}
      isAuthenticated={identity.authenticated}
      wikiMaterial={wikiMaterial}
    />
  );
}
