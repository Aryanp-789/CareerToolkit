"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { EbookLibraryCategory, EbookLibraryItem } from "@/lib/ebooks/catalog";
import type { R2EbookNote } from "@/lib/ebooks/r2-catalog";
import {
  buildUnifiedLibraryEntries,
  filterUnifiedLibraryEntries,
  type LibraryAccessFilter,
  type UnifiedLibraryEntry,
} from "@/lib/ebooks/unified-catalog";
import { EbookAccessButton } from "@/components/ebooks/EbookAccessButton";
import { useEbookCheckout } from "@/components/ebooks/useEbookCheckout";

type LibraryItem = EbookLibraryItem & { hasAccess: boolean };
type SortOrder = "newest" | "oldest" | "alphabetical";
type CatalogResponse = { notes?: R2EbookNote[]; error?: string };

function isAccessFilter(value: string): value is LibraryAccessFilter {
  return value === "all" || value === "free" || value === "restricted";
}

function isSortOrder(value: string): value is SortOrder {
  return value === "newest" || value === "oldest" || value === "alphabetical";
}

function cloudNoteUrl(endpoint: "document" | "download", key: string) {
  const query = new URLSearchParams({ key });
  return `/api/ebooks/${endpoint}?${query.toString()}`;
}

function cloudFileTypeLabel(fileExtension: R2EbookNote["fileExtension"]) {
  if (fileExtension === "txt") return "Text Notes";
  if (fileExtension === "pdf") return "PDF Document";
  return "Word Document";
}

function entryTimestamp(entry: UnifiedLibraryEntry) {
  const date = entry.source === "supabase" ? entry.item.createdAt : entry.item.lastModified;
  const timestamp = date ? Date.parse(date) : 0;
  return Number.isNaN(timestamp) ? 0 : timestamp;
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
  const [accessFilter, setAccessFilter] = useState<LibraryAccessFilter>("all");
  const [sortOrder, setSortOrder] = useState<SortOrder>("newest");
  const [r2Notes, setR2Notes] = useState<R2EbookNote[]>([]);
  const [r2Loading, setR2Loading] = useState(true);
  const [r2Error, setR2Error] = useState("");
  const [selectedNote, setSelectedNote] = useState<R2EbookNote | null>(null);
  const [documentText, setDocumentText] = useState("");
  const [documentLoading, setDocumentLoading] = useState(false);
  const [documentError, setDocumentError] = useState("");
  const viewerRef = useRef<HTMLDivElement | null>(null);
  const documentRequestRef = useRef<AbortController | null>(null);
  const { checkoutScript, checkoutReady, activeEbookId, message, purchase } = useEbookCheckout();
  const { categories: mergedCategories, entries } = useMemo(
    () => buildUnifiedLibraryEntries(ebooks, r2Notes, categories),
    [ebooks, r2Notes, categories],
  );
  const mainCategories = mergedCategories.filter((category) => !category.parentId);
  const subcategories = mergedCategories.filter((category) => category.parentId === mainCategoryId);
  const Heading = headingLevel;

  const loadR2Notes = useCallback(async () => {
    setR2Loading(true);
    setR2Error("");
    try {
      const response = await fetch("/api/ebooks/search", { cache: "no-store" });
      const result = await response.json() as CatalogResponse;
      if (!response.ok) throw new Error(result.error || "Cloud notes are temporarily unavailable.");
      if (!Array.isArray(result.notes)) throw new Error("Cloud Notes returned an invalid catalog.");
      setR2Notes(result.notes);
    } catch (error) {
      setR2Error(error instanceof Error ? error.message : "Cloud notes are temporarily unavailable.");
    } finally {
      setR2Loading(false);
    }
  }, []);

  useEffect(() => {
    void loadR2Notes();
    return () => documentRequestRef.current?.abort();
  }, [loadR2Notes]);

  useEffect(() => {
    if (selectedNote) viewerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [selectedNote]);

  const visibleEntries = useMemo(() => {
    const filtered = filterUnifiedLibraryEntries(
      entries,
      query,
      mainCategoryId,
      subcategoryId,
      accessFilter,
    );
    return filtered.sort((left, right) => {
      if (sortOrder === "alphabetical") return left.item.title.localeCompare(right.item.title);
      const difference = entryTimestamp(left) - entryTimestamp(right);
      return sortOrder === "newest" ? -difference : difference;
    });
  }, [entries, query, mainCategoryId, subcategoryId, accessFilter, sortOrder]);

  async function viewNote(note: R2EbookNote) {
    documentRequestRef.current?.abort();
    const controller = new AbortController();
    documentRequestRef.current = controller;
    setSelectedNote(note);
    setDocumentText("");
    setDocumentError("");
    setDocumentLoading(true);
    try {
      const response = await fetch(cloudNoteUrl("document", note.objectKey), { signal: controller.signal });
      if (!response.ok) {
        const result = await response.json() as { error?: string };
        throw new Error(result.error || "Unable to load these notes.");
      }
      setDocumentText(await response.text());
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      setDocumentError(error instanceof Error ? error.message : "Unable to load these notes.");
    } finally {
      if (documentRequestRef.current === controller) {
        documentRequestRef.current = null;
        setDocumentLoading(false);
      }
    }
  }

  function closeNote() {
    documentRequestRef.current?.abort();
    documentRequestRef.current = null;
    setSelectedNote(null);
    setDocumentText("");
    setDocumentError("");
    setDocumentLoading(false);
  }

  return (
    <section className="ebook-library" aria-labelledby="ebook-library-title">
      {checkoutScript}
      <div className="ebook-library-heading">
        <div>
          <span className="eyebrow">CareerToolkit learning resources</span>
          <Heading id="ebook-library-title">{title}</Heading>
          <p className="muted">
            Browse published ebooks and live Cloud documents together across technology, engineering, business, and career growth.
          </p>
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
      {r2Error ? (
        <div className="notice" role="alert">
          <p>{r2Error} Published Supabase ebooks are still available.</p>
          <button className="btn secondary" type="button" onClick={() => void loadR2Notes()}>
            Retry Cloud Notes
          </button>
        </div>
      ) : null}
      <p className="ebook-result-count" aria-live="polite">
        {visibleEntries.length} {visibleEntries.length === 1 ? "learning resource" : "learning resources"}
      </p>
      {visibleEntries.length ? (
        <div className="ebook-grid">
          {visibleEntries.map((entry) => (
            <article
              className="card ebook-card"
              key={entry.source === "supabase" ? `supabase:${entry.item.id}` : entry.item.id}
            >
              {entry.source === "supabase" ? (
                <>
                  <Link className="ebook-cover-link" href={`/ebooks/${entry.item.id}`} aria-label={`View ${entry.item.title}`}>
                    {entry.item.coverUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={entry.item.coverUrl} alt={`${entry.item.title} cover`} className="ebook-cover" />
                    ) : (
                      <div className="ebook-cover ebook-cover-placeholder" aria-hidden="true">CareerToolkit</div>
                    )}
                  </Link>
                  <div className="ebook-card-meta">
                    <span className="tag tag-source">Supabase Ebook</span>
                    <span className="tag tag-content-type">PDF Ebook</span>
                    {entry.item.categoryName
                      ? <span className="tag">{entry.item.categoryName}</span>
                      : <span className="tag">Uncategorized</span>}
                    <span className={`tag ${entry.item.accessLevel === "free" ? "tag-free" : "tag-restricted"}`}>
                      {entry.item.accessLevel === "free" ? "Free" : "Restricted"}
                    </span>
                  </div>
                  <h2><Link href={`/ebooks/${entry.item.id}`}>{entry.item.title}</Link></h2>
                  <p className="muted">{entry.item.author ? `By ${entry.item.author}` : "Author not listed"}</p>
                  <p className="ebook-card-description">
                    {entry.item.description || "A practical guide for your learning journey."}
                  </p>
                  <div className="ebook-card-actions">
                    <Link className="btn secondary" href={`/ebooks/${entry.item.id}`}>View details</Link>
                    <EbookAccessButton
                      ebook={entry.item}
                      isAuthenticated={isAuthenticated}
                      checkoutReady={checkoutReady}
                      activeEbookId={activeEbookId}
                      purchase={purchase}
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="ebook-cover ebook-cover-placeholder cloud-notes-cover" aria-hidden="true">
                    {entry.item.fileExtension.toUpperCase()}
                  </div>
                  <div className="ebook-card-meta">
                    <span className="tag tag-cloud-notes">Cloud Library</span>
                    <span className="tag tag-content-type">{cloudFileTypeLabel(entry.item.fileExtension)}</span>
                    <span className="tag">{entry.item.categoryDisplayName}</span>
                  </div>
                  <h2>{entry.item.title}</h2>
                  <p className="muted">{entry.item.technologyName} · {cloudFileTypeLabel(entry.item.fileExtension)}</p>
                  <p className="ebook-card-description">{entry.item.description}</p>
                  <div className="ebook-card-actions">
                    {isAuthenticated ? (
                      <>
                        {entry.item.fileExtension === "txt" ? (
                          <button className="btn secondary" type="button" onClick={() => void viewNote(entry.item)}>
                            Read notes
                          </button>
                        ) : null}
                        {entry.item.fileExtension === "pdf" ? (
                          <button
                            className="btn secondary"
                            type="button"
                            onClick={() => {
                              documentRequestRef.current?.abort();
                              documentRequestRef.current = null;
                              setSelectedNote(entry.item);
                              setDocumentText("");
                              setDocumentError("");
                              setDocumentLoading(false);
                            }}
                          >
                            Preview PDF
                          </button>
                        ) : null}
                        <a className="btn" href={cloudNoteUrl("download", entry.item.objectKey)}>
                          Download {entry.item.fileExtension.toUpperCase()}
                        </a>
                      </>
                    ) : (
                      <Link className="btn" href="/login">Sign in to access notes</Link>
                    )}
                  </div>
                </>
              )}
            </article>
          ))}
        </div>
      ) : r2Loading ? (
        <div className="ebook-empty-state">
          <h2>Loading Cloud Library</h2>
          <p className="muted">Checking the available cloud documents. Published Supabase ebooks will appear here too.</p>
        </div>
      ) : (
        <div className="ebook-empty-state">
          <h2>{entries.length ? "No matching learning resources" : "No learning resources available yet"}</h2>
          <p className="muted">
            {entries.length
              ? "Try a different search or clear one or more filters."
              : "Published Supabase ebooks and available Cloud Notes will appear here."}
          </p>
        </div>
      )}
      {selectedNote ? (
        <div
          ref={viewerRef}
          className="r2-notes-viewer"
          aria-labelledby="r2-notes-viewer-title"
          aria-live="polite"
        >
          <div className="r2-notes-viewer-heading">
            <div>
              <span className="tag tag-cloud-notes">Cloud Library</span>
              <h2 id="r2-notes-viewer-title">{selectedNote.title}</h2>
              <p className="muted">{selectedNote.categoryName} / {selectedNote.technologyName}</p>
            </div>
            <button className="btn secondary" type="button" onClick={closeNote}>Close</button>
          </div>
          {selectedNote.fileExtension === "pdf" ? (
            <iframe
              className="r2-pdf-preview"
              title={`${selectedNote.title} PDF preview`}
              src={cloudNoteUrl("document", selectedNote.objectKey)}
            />
          ) : (
            <>
              {documentLoading ? <p className="muted" role="status">Loading notes securely...</p> : null}
              {documentError ? <p className="r2-notes-error" role="alert">{documentError}</p> : null}
              {!documentLoading && !documentError ? <pre>{documentText}</pre> : null}
            </>
          )}
          {isAuthenticated ? (
            <a className="btn" href={cloudNoteUrl("download", selectedNote.objectKey)}>
              Download {selectedNote.fileExtension.toUpperCase()}
            </a>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
