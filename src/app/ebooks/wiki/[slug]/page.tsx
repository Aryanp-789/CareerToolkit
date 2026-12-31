import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { WikiMarkdown } from "@/components/ebooks/WikiMarkdown";
import { loadWikiLearningLibrary, loadWikiPage } from "@/lib/ebooks/wiki-catalog";
import { formatWikiSummary, formatWikiTitle } from "@/lib/ebooks/wiki-presentation";
import { isPublicWikiDetailPage, wikiDetailHref, wikiRouteSlugCandidates } from "@/lib/ebooks/wiki-routes";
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

  const wikiLibrary = await loadWikiLearningLibrary(supabase);
  const relatedResources = wikiLibrary.resources
    .filter((resource) =>
      resource.wikiPath !== page.wikiPath &&
      ((page.categorySlug && resource.categorySlug === page.categorySlug) ||
        (page.parentCategorySlug && resource.parentCategorySlug === page.parentCategorySlug)),
    )
    .slice(0, 3);
  const categoryLabel = [page.parentCategoryName, page.categoryName].filter(Boolean).join(" / ");
  const pageTitle = formatWikiTitle(page.title);
  const pageSummary = formatWikiSummary(page.summary);
  return (
    <main className="container section wiki-detail-page">
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <ol>
          <li><Link href="/">Home</Link></li>
          <li><Link href="/ebooks">Learning library</Link></li>
          <li><span aria-current="page">{pageTitle}</span></li>
        </ol>
      </nav>
      <Link href="/ebooks" className="muted">← Back to learning library</Link>
      <article className="wiki-detail">
        <div className="ebook-card-meta">
          <span className="tag tag-free">Free Wiki material</span>
          {categoryLabel ? <span className="tag">{categoryLabel}</span> : null}
        </div>
        <h1>{pageTitle}</h1>
        <p className="muted">{page.author ? `By ${page.author}` : "Public learning material from the GitHub Wiki"}</p>
        {pageSummary ? <p className="wiki-summary">{pageSummary}</p> : null}
        <WikiMarkdown content={page.bodyMarkdown} title={pageTitle} />
      </article>
      {relatedResources.length ? (
        <section className="wiki-related" aria-labelledby="wiki-related-title">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Continue exploring</span>
              <h2 id="wiki-related-title">Related resources</h2>
            </div>
          </div>
          <div className="wiki-resource-grid">
            {relatedResources.map((resource) => {
              const summary = formatWikiSummary(resource.summary);
              return (
                <article className="card wiki-resource-card" key={resource.wikiPath}>
                  <span className="tag tag-free">Free Wiki material</span>
                  <h3><Link href={wikiDetailHref(resource.wikiPath)}>{formatWikiTitle(resource.title)}</Link></h3>
                  {summary ? <p>{summary}</p> : null}
                  <Link className="btn secondary" href={wikiDetailHref(resource.wikiPath)}>Read resource</Link>
                </article>
              );
            })}
          </div>
        </section>
      ) : null}
    </main>
  );
}
