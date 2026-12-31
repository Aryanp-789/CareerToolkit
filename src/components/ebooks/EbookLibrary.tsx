"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { EbookLibraryCategory, EbookLibraryItem } from "@/lib/ebooks/catalog";
import { EbookAccessButton } from "@/components/ebooks/EbookAccessButton";
import { useEbookCheckout } from "@/components/ebooks/useEbookCheckout";

type LibraryItem = EbookLibraryItem & { hasAccess: boolean };
type SortOrder = "newest" | "oldest" | "alphabetical";
type AccessFilter = "all" | "free" | "restricted";

function isAccessFilter(value: string): value is AccessFilter {
  return value === "all" || value === "free" || value === "restricted";
}

function isSortOrder(value: string): value is SortOrder {
  return value === "newest" || value === "oldest" || value === "alphabetical";
}

export function EbookLibrary({
  ebooks,
  categories,
  isAuthenticated,
  initialSearch = "",
  title = "Technology and methodology library",
  headingLevel = "h1",
}: {
  ebooks: LibraryItem[];
  categories: EbookLibraryCategory[];
  isAuthenticated: boolean;
  initialSearch?: string;
  title?: string;
  headingLevel?: "h1" | "h2";
}) {
  const [query, setQuery] = useState(initialSearch);
  const [mainCategoryId, setMainCategoryId] = useState("");
  const [subcategoryId, setSubcategoryId] = useState("");
  const [accessFilter, setAccessFilter] = useState<AccessFilter>("all");
  const [sortOrder, setSortOrder] = useState<SortOrder>("newest");
  const { checkoutScript, checkoutReady, activeEbookId, message, purchase } = useEbookCheckout();
  const mainCategories = categories.filter((category) => !category.parentId);
  const subcategories = categories.filter((category) => category.parentId === mainCategoryId);
  const Heading = headingLevel;

  const visibleEbooks = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    const filtered = ebooks.filter((ebook) => {
      const searchableText = [
        ebook.title,
        ebook.author ?? "",
        ebook.description,
        ebook.categoryName ?? "",
        ebook.mainCategoryName ?? "",
        ebook.subcategoryName ?? "",
        ...ebook.learningOutcomes,
      ].join(" ").toLocaleLowerCase();
      const matchesQuery = !normalizedQuery || searchableText.includes(normalizedQuery);
      const matchesMain = !mainCategoryId || ebook.mainCategoryId === mainCategoryId;
      const matchesSubcategory = !subcategoryId || ebook.subcategoryId === subcategoryId;
      const matchesAccess = accessFilter === "all" || ebook.accessLevel === accessFilter;
      return matchesQuery && matchesMain && matchesSubcategory && matchesAccess;
    });

    return filtered.sort((left, right) => {
      if (sortOrder === "alphabetical") return left.title.localeCompare(right.title);
      const dateOrder = Date.parse(left.createdAt) - Date.parse(right.createdAt);
      return sortOrder === "newest" ? -dateOrder : dateOrder;
    });
  }, [ebooks, query, mainCategoryId, subcategoryId, accessFilter, sortOrder]);

  return (
    <section className="ebook-library" aria-labelledby="ebook-library-title">
      {checkoutScript}
      <div className="ebook-library-heading">
        <div>
          <span className="eyebrow">CareerToolkit learning resources</span>
          <Heading id="ebook-library-title">{title}</Heading>
          <p className="muted">Explore practical guides across technology, software engineering, business, and career growth.</p>
        </div>
      </div>
      <div className="ebook-library-toolbar">
        <label>
          <span>Search title, author, technology, or methodology</span>
          <input
            type="search"
            placeholder="Try React, Python, Agile, or an author"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <label>
          <span>Main category</span>
          <select
            value={mainCategoryId}
            onChange={(event) => {
              setMainCategoryId(event.target.value);
              setSubcategoryId("");
            }}
          >
            <option value="">All main categories</option>
            {mainCategories.map((category) => (
              <option key={category.id} value={category.id}>{category.name}</option>
            ))}
          </select>
        </label>
        <label>
          <span>Subcategory</span>
          <select
            value={subcategoryId}
            onChange={(event) => setSubcategoryId(event.target.value)}
            disabled={!mainCategoryId || !subcategories.length}
          >
            <option value="">All subcategories</option>
            {subcategories.map((category) => (
              <option key={category.id} value={category.id}>{category.name}</option>
            ))}
          </select>
        </label>
        <label>
          <span>Access</span>
          <select
            value={accessFilter}
            onChange={(event) => {
              if (isAccessFilter(event.target.value)) setAccessFilter(event.target.value);
            }}
          >
            <option value="all">Free and restricted</option>
            <option value="free">Free</option>
            <option value="restricted">Restricted</option>
          </select>
        </label>
        <label>
          <span>Sort by</span>
          <select
            value={sortOrder}
            onChange={(event) => {
              if (isSortOrder(event.target.value)) setSortOrder(event.target.value);
            }}
          >
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
            <option value="alphabetical">Alphabetical</option>
          </select>
        </label>
      </div>
      {message ? <p className="notice" role="status">{message}</p> : null}
      <p className="ebook-result-count" aria-live="polite">
        {visibleEbooks.length} {visibleEbooks.length === 1 ? "ebook" : "ebooks"}
      </p>
      {visibleEbooks.length ? (
        <div className="ebook-grid">
          {visibleEbooks.map((ebook) => (
            <article className="card ebook-card" key={ebook.id}>
              <Link className="ebook-cover-link" href={`/ebooks/${ebook.id}`} aria-label={`View ${ebook.title}`}>
                {ebook.coverUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={ebook.coverUrl} alt={`${ebook.title} cover`} className="ebook-cover" />
                ) : (
                  <div className="ebook-cover ebook-cover-placeholder" aria-hidden="true">CareerToolkit</div>
                )}
              </Link>
              <div className="ebook-card-meta">
                {ebook.categoryName ? <span className="tag">{ebook.categoryName}</span> : <span className="tag">Uncategorized</span>}
                <span className={`tag ${ebook.accessLevel === "free" ? "tag-free" : "tag-restricted"}`}>
                  {ebook.accessLevel === "free" ? "Free" : "Restricted"}
                </span>
              </div>
              <h2><Link href={`/ebooks/${ebook.id}`}>{ebook.title}</Link></h2>
              <p className="muted">{ebook.author ? `By ${ebook.author}` : "Author not listed"}</p>
              <p className="ebook-card-description">
                {ebook.description || "A practical guide for your learning journey."}
              </p>
              <div className="ebook-card-actions">
                <Link className="btn secondary" href={`/ebooks/${ebook.id}`}>View details</Link>
                <EbookAccessButton
                  ebook={ebook}
                  isAuthenticated={isAuthenticated}
                  checkoutReady={checkoutReady}
                  activeEbookId={activeEbookId}
                  purchase={purchase}
                />
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="ebook-empty-state">
          <h2>{ebooks.length ? "No matching ebooks" : "No ebooks published yet"}</h2>
          <p className="muted">
            {ebooks.length
              ? "Try a different search or clear one or more filters."
              : "Published learning resources will appear here when they are available."}
          </p>
        </div>
      )}
    </section>
  );
}
