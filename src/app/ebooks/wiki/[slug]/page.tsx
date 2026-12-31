import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { WikiMarkdown } from "@/components/ebooks/WikiMarkdown";
import { loadWikiPage } from "@/lib/ebooks/wiki-catalog";
import { isPublicWikiDetailPage, wikiRouteSlugCandidates } from "@/lib/ebooks/wiki-routes";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Wiki learning material | CareerToolkit",
  description: "Public technology and methodology learning material from the CareerToolkit GitHub Wiki.",
};

export default async function WikiLearningPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();
  let page: Awaited<ReturnType<typeof loadWikiPage>> = null;
  for (const wikiPath of wikiRouteSlugCandidates(slug)) {
    page = await loadWikiPage(supabase, wikiPath);
    if (page) break;
  }
  if (!isPublicWikiDetailPage(page)) notFound();

  const categoryLabel = [page.parentCategoryName, page.categoryName].filter(Boolean).join(" / ");
  return (
    <main className="container section wiki-detail-page">
      <Link href="/ebooks" className="muted">← Back to learning library</Link>
      <article className="wiki-detail">
        <div className="ebook-card-meta">
          <span className="tag tag-free">Free Wiki material</span>
          {categoryLabel ? <span className="tag">{categoryLabel}</span> : null}
        </div>
        <h1>{page.title}</h1>
        <p className="muted">{page.author ? `By ${page.author}` : "Public learning material from the GitHub Wiki"}</p>
        {page.summary ? <p className="wiki-summary">{page.summary}</p> : null}
        <WikiMarkdown content={page.bodyMarkdown} />
      </article>
    </main>
  );
}
