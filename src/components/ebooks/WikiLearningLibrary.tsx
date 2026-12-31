"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { WikiLearningCategory, WikiLearningResource } from "@/lib/ebooks/wiki-catalog";
import { wikiDetailHref } from "@/lib/ebooks/wiki-routes";
import { formatWikiSummary, formatWikiTitle } from "@/lib/ebooks/wiki-presentation";

export function WikiLearningLibrary({
  resources,
  categories,
  syncedAt,
  migrationRequired,
  initialSearch = "",
}: {
  resources: WikiLearningResource[];
  categories: WikiLearningCategory[];
  syncedAt: string | null;
  migrationRequired: boolean;
  initialSearch?: string;
}) {
  const [query, setQuery] = useState(initialSearch);
  const [categorySlug, setCategorySlug] = useState("");
  const [parentCategorySlug, setParentCategorySlug] = useState("");

  const mainCategories = categories.filter((category) => !category.parentSlug);
  const subcategories = categories.filter((category) => category.parentSlug === parentCategorySlug);
  const visibleResources = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    return resources.filter((resource) => {
      const text = [
        resource.title,
        resource.author ?? "",
        resource.summary ?? "",
        ...resource.learningOutcomes,
        resource.categoryName ?? "",
        resource.parentCategoryName ?? "",
      ].join(" ").toLocaleLowerCase();
      const categoryMatches = !categorySlug || resource.categorySlug === categorySlug;
      const parentMatches =
        !parentCategorySlug ||
        resource.parentCategorySlug === parentCategorySlug ||
        (!resource.parentCategorySlug && resource.categorySlug === parentCategorySlug);
      return (!normalizedQuery || text.includes(normalizedQuery)) && categoryMatches && parentMatches;
    });
  }, [resources, query, categorySlug, parentCategorySlug]);

  return (
    <section className="wiki-resource-library" aria-labelledby="wiki-resource-title">
      <div className="wiki-resource-heading">
        <div>
          <span className="eyebrow">Community learning material</span>
          <h2 id="wiki-resource-title">GitHub Wiki learning resources</h2>
          <p className="muted">
            Public Markdown learning material synchronized by an administrator. Wiki resources are free and do not alter ebook purchases.
          </p>
        </div>
        {syncedAt ? (
          <p className="muted wiki-sync-time">
            Last synchronized {new Date(syncedAt).toISOString()}
          </p>
        ) : null}
      </div>

      {migrationRequired ? (
        <div className="wiki-library-notice" role="status">
          The Wiki library database migration is required before synchronized resources can appear.
        </div>
      ) : (
        <>
          <div className="wiki-resource-toolbar">
            <label>
              <span>Search Wiki titles, authors, descriptions, or topics</span>
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Try Kubernetes, Terraform, or an author"
              />
            </label>
            <label>
              <span>Main topic</span>
              <select
                value={parentCategorySlug}
                onChange={(event) => {
                  setParentCategorySlug(event.target.value);
                  setCategorySlug("");
                }}
              >
                <option value="">All topics</option>
                {mainCategories.map((category) => (
                  <option key={category.slug} value={category.slug}>{category.name}</option>
                ))}
              </select>
            </label>
            <label>
              <span>Subtopic</span>
              <select
                value={categorySlug}
                onChange={(event) => setCategorySlug(event.target.value)}
                disabled={!parentCategorySlug || subcategories.length === 0}
              >
                <option value="">All subtopics</option>
                {subcategories.map((category) => (
                  <option key={category.slug} value={category.slug}>{category.name}</option>
                ))}
              </select>
            </label>
          </div>

          <p className="muted wiki-result-count" aria-live="polite">
            {visibleResources.length} {visibleResources.length === 1 ? "Wiki resource" : "Wiki resources"}
          </p>
          {visibleResources.length ? (
            <div className="wiki-resource-grid">
            {visibleResources.map((resource) => {
              const summary = formatWikiSummary(resource.summary);
              return (
              <article className="card wiki-resource-card" key={resource.wikiPath}>
                <div className="ebook-card-meta">
                  <span className="tag tag-free">Free Wiki material</span>
                  {resource.categoryName
                    ? <span className="tag">{[resource.parentCategoryName, resource.categoryName].filter(Boolean).join(" / ")}</span>
                    : null}
                </div>
                <h3>
                  <Link href={wikiDetailHref(resource.wikiPath)}>
                    {formatWikiTitle(resource.title)}
                  </Link>
                </h3>
                <p className="muted">{resource.author ? `By ${resource.author}` : "Author not listed"}</p>
                {summary ? <p>{summary}</p> : null}
                <Link className="btn secondary" href={wikiDetailHref(resource.wikiPath)}>
                  Read learning material
                </Link>
              </article>
              );
            })}
            </div>
          ) : (
            <div className="ebook-empty-state">
              <h3>{resources.length ? "No matching Wiki resources" : "No Wiki content synchronized yet"}</h3>
              <p className="muted">
                {resources.length
                  ? "Try a different search or topic."
                  : "An authorized administrator can synchronize the public Wiki from the admin console."}
              </p>
            </div>
          )}
        </>
      )}
    </section>
  );
}
