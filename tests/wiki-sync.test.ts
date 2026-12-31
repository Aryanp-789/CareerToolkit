import { describe, expect, it } from "vitest";
import { parseWikiPage } from "@/lib/ebooks/wiki-parser";
import {
  analyzeWikiSourceFiles,
  parseWikiSourceFiles,
  prepareWikiSnapshot,
} from "@/lib/ebooks/wiki-sync-core";
import {
  isPublicWikiDetailPage,
  wikiDetailHref,
  wikiRouteSlugCandidates,
} from "@/lib/ebooks/wiki-routes";

describe("GitHub Wiki parser", () => {
  it("imports current flat pages without frontmatter using their first heading and excerpt", () => {
    const result = parseWikiPage(
      "Kubernetes-Interview-Guide.md",
      "# Kubernetes Interview Guide\n\nA public guide to Kubernetes operations and troubleshooting.\n\n## Scheduling",
    );

    expect(result).toMatchObject({
      page: {
        wiki_path: "Kubernetes-Interview-Guide",
        page_kind: "article",
        title: "Kubernetes Interview Guide",
        summary: "A public guide to Kubernetes operations and troubleshooting.",
      },
    });
  });

  it("preserves Unicode and special characters in the canonical database slug and detail URL", () => {
    const wikiPath = "Senior DevOps's & SRE – résumé #2?.md";
    const parsed = parseWikiPage(wikiPath, "# Senior DevOps Guide\n\nPublic learning content.");

    expect(parsed).toMatchObject({
      page: {
        wiki_path: "Senior DevOps's & SRE – résumé #2?",
        page_kind: "article",
        body_markdown: "# Senior DevOps Guide\n\nPublic learning content.",
      },
    });
    if (!("page" in parsed)) throw new Error("Expected a valid public article.");
    const href = wikiDetailHref(parsed.page.wiki_path);
    const routeSlug = href.slice("/ebooks/wiki/".length);
    expect(wikiRouteSlugCandidates(routeSlug)).toContain(parsed.page.wiki_path);
    expect(isPublicWikiDetailPage({ pageKind: parsed.page.page_kind })).toBe(true);
  });

  it("falls back safely when the route slug contains malformed percent encoding", () => {
    expect(wikiRouteSlugCandidates("bad%slug")).toEqual(["bad%slug"]);
  });

  it("parses hierarchical category metadata and learning outcomes", () => {
    const result = parseWikiPage(
      "Topic--cloud-computing-devops--kubernetes.md",
      [
        "---",
        "kind: topic",
        "title: Kubernetes",
        "category_slug: cloud-computing-devops-kubernetes",
        "parent_category_slug: cloud-computing-devops",
        "parent_category_name: Cloud Computing and DevOps",
        "learning_outcomes:",
        "  - Explain scheduling",
        "---",
        "Learn Kubernetes fundamentals.",
      ].join("\n"),
    );

    expect(result).toMatchObject({
      page: {
        page_kind: "topic",
        category_slug: "cloud-computing-devops-kubernetes",
        parent_category_slug: "cloud-computing-devops",
        learning_outcomes: ["Explain scheduling"],
      },
    });
  });

  it("does not import restricted or draft pages into the public snapshot", () => {
    expect(parseWikiPage("Paid-Notes.md", "---\nvisibility: restricted\n---\nPrivate notes."))
      .toEqual({ skipped: "not marked for public publication" });
    expect(parseWikiPage("Draft.md", "---\ndraft: true\n---\nDraft notes."))
      .toEqual({ skipped: "not marked for public publication" });
  });

  it("rejects malformed or incomplete chapter metadata", () => {
    expect(() => parseWikiPage("Chapter--guide--01--intro.md", "---\nkind: chapter\n---\nBody"))
      .toThrow("must reference an existing ebook_id");
    expect(() => parseWikiPage("Broken.md", "---\nkind: [\n---\nBody"))
      .toThrow();
  });

  it("reports all parse failures and unsupported page types without losing the other pages", () => {
    const analysis = analyzeWikiSourceFiles([
      { wikiPath: "Good.md", content: "# Good page\n\nValid public content." },
      { wikiPath: "Unsupported.md", content: "---\nkind: unsupported\n---\nContent." },
      { wikiPath: "Malformed.md", content: "---\nkind: [\n---\nContent." },
    ]);

    expect(analysis.diagnostics).toMatchObject({
      discoveredPages: 3,
      failedPages: [
        { wikiPath: "Unsupported.md" },
        { wikiPath: "Malformed.md" },
      ],
      invalidPageTypes: [{ wikiPath: "Unsupported.md" }],
    });
    expect(analysis.parsedFiles).toHaveLength(1);
    expect(analysis.parsedFiles[0]?.result).toMatchObject({
      page: { wiki_path: "Good", page_kind: "article" },
    });
  });

  it("detects duplicate slugs irrespective of case and Unicode normalization", () => {
    const analysis = analyzeWikiSourceFiles([
      { wikiPath: "Café-Guide.md", content: "# Cafe guide\n\nFirst." },
      { wikiPath: "Cafe\u0301-guide.MD", content: "# Cafe guide\n\nDuplicate." },
    ]);

    expect(analysis.diagnostics.discoveredPages).toBe(2);
    expect(analysis.diagnostics.duplicateSlugs).toEqual([
      {
        wikiPath: "Cafe\u0301-guide.MD",
        duplicateOf: "Café-Guide.md",
        slug: "Cafe\u0301-guide",
      },
    ]);
    expect(analysis.parsedFiles).toHaveLength(1);
  });
});

describe("Wiki detail access", () => {
  it("keeps missing records and non-article page types inaccessible", () => {
    expect(isPublicWikiDetailPage(null)).toBe(false);
    expect(isPublicWikiDetailPage(undefined)).toBe(false);
    expect(isPublicWikiDetailPage({ pageKind: "category" })).toBe(false);
    expect(isPublicWikiDetailPage({ pageKind: "ebook" })).toBe(false);
    expect(isPublicWikiDetailPage({ pageKind: "chapter" })).toBe(false);
  });

  it("allows public articles and topics with valid content", () => {
    expect(isPublicWikiDetailPage({ pageKind: "article" })).toBe(true);
    expect(isPublicWikiDetailPage({ pageKind: "topic" })).toBe(true);
  });
});

describe("Wiki snapshot preparation", () => {
  it("links only existing free ebooks and skips restricted or missing ebook references", () => {
    const parsed = parseWikiSourceFiles([
      {
        wikiPath: "Ebook--free-guide.md",
        content: "---\nkind: ebook\nebook_id: 11111111-1111-4111-8111-111111111111\n---\nFree content.",
      },
      {
        wikiPath: "Chapter--paid-guide--01--intro.md",
        content: "---\nkind: chapter\nebook_id: 22222222-2222-4222-8222-222222222222\nchapter_order: 1\n---\nPaid chapter.",
      },
      {
        wikiPath: "Chapter--missing-guide--01--intro.md",
        content: "---\nkind: chapter\nebook_id: 33333333-3333-4333-8333-333333333333\nchapter_order: 1\n---\nUnmatched chapter.",
      },
      {
        wikiPath: "Chapter--unpublished-guide--01--intro.md",
        content: "---\nkind: chapter\nebook_id: 44444444-4444-4444-8444-444444444444\nchapter_order: 1\n---\nUnpublished chapter.",
      },
    ]);

    const result = prepareWikiSnapshot(
      parsed,
      new Map([
        ["11111111-1111-4111-8111-111111111111", {
          id: "11111111-1111-4111-8111-111111111111",
          accessLevel: "free",
          published: true,
        }],
        ["22222222-2222-4222-8222-222222222222", {
          id: "22222222-2222-4222-8222-222222222222",
          accessLevel: "restricted",
          published: true,
        }],
        ["44444444-4444-4444-8444-444444444444", {
          id: "44444444-4444-4444-8444-444444444444",
          accessLevel: "free",
          published: false,
        }],
      ]),
    );

    expect(result.pages.map((page) => page.ebook_id)).toEqual([
      "11111111-1111-4111-8111-111111111111",
    ]);
    expect(result.skipped).toHaveLength(3);
  });
});
