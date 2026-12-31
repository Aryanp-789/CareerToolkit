import matter from "gray-matter";

export type WikiPageKind = "article" | "category" | "topic" | "ebook" | "chapter";

export type WikiPageRecord = {
  wiki_path: string;
  page_kind: WikiPageKind;
  title: string;
  author: string | null;
  summary: string | null;
  body_markdown: string;
  category_slug: string | null;
  category_name: string | null;
  parent_category_slug: string | null;
  parent_category_name: string | null;
  ebook_id: string | null;
  chapter_order: number | null;
  learning_outcomes: string[];
};

export type WikiParseResult =
  | { page: WikiPageRecord }
  | { skipped: string };

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const pageKinds = new Set<WikiPageKind>(["article", "category", "topic", "ebook", "chapter"]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function optionalText(value: unknown, label: string, maximumLength: number): string | null {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string" || value.trim().length > maximumLength) {
    throw new Error(`Invalid ${label} metadata.`);
  }
  const text = value.trim();
  return text || null;
}

function optionalSlug(value: unknown, label: string): string | null {
  const slug = optionalText(value, label, 120);
  if (slug && !slugPattern.test(slug)) throw new Error(`Invalid ${label} metadata.`);
  return slug;
}

function humanizePageName(wikiPath: string) {
  return wikiPath
    .replace(/\.md$/i, "")
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function excerptFromMarkdown(markdown: string): string | null {
  for (const line of markdown.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (
      !trimmed ||
      /^#{1,6}\s/.test(trimmed) ||
      /^([-*_]\s*){3,}$/.test(trimmed) ||
      /^```/.test(trimmed) ||
      /^\|/.test(trimmed) ||
      /^!\[/.test(trimmed)
    ) {
      continue;
    }

    const excerpt = trimmed
      .replace(/^>\s?/, "")
      .replace(/^\s*[-*+]\s+/, "")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/[*_`~]/g, "")
      .replace(/\s+/g, " ")
      .trim();
    if (excerpt) return excerpt.slice(0, 420);
  }
  return null;
}

function inferredKind(wikiPath: string, metadata: Record<string, unknown>): WikiPageKind {
  const explicitKind = metadata.kind;
  if (explicitKind !== undefined) {
    if (typeof explicitKind !== "string" || !pageKinds.has(explicitKind as WikiPageKind)) {
      throw new Error("Invalid kind metadata.");
    }
    return explicitKind as WikiPageKind;
  }

  const fileName = wikiPath.replace(/\.md$/i, "");
  const prefix = fileName.split("--", 1)[0]?.toLowerCase();
  if (prefix === "category" || prefix === "topic" || prefix === "ebook" || prefix === "chapter") {
    return prefix;
  }
  return "article";
}

function inferredCategorySlugs(wikiPath: string, kind: WikiPageKind) {
  const fileName = wikiPath.replace(/\.md$/i, "");
  const parts = fileName.split("--");
  if (kind === "category" && parts.length === 2) {
    return { categorySlug: parts[1] ?? null, parentCategorySlug: null };
  }
  if (kind === "topic" && parts.length >= 3) {
    const parentCategorySlug = parts[1] ?? null;
    const topicSlug = parts.slice(2).join("-");
    return {
      categorySlug: parentCategorySlug && topicSlug ? `${parentCategorySlug}-${topicSlug}` : topicSlug,
      parentCategorySlug,
    };
  }
  return { categorySlug: null, parentCategorySlug: null };
}

function inferredChapterOrder(wikiPath: string): number | null {
  const match = wikiPath.match(/^Chapter--.+?--(\d{1,3})--.+\.md$/i);
  return match ? Number(match[1]) : null;
}

export function parseWikiPage(wikiPath: string, source: string): WikiParseResult {
  if (!/^[^/\\]+\.md$/i.test(wikiPath) || wikiPath.length > 200) {
    throw new Error("Wiki page paths must be root-level Markdown files.");
  }

  const parsed = matter(source);
  const metadata = isRecord(parsed.data) ? parsed.data : {};
  const published = metadata.published;
  const draft = metadata.draft;
  if (published !== undefined && typeof published !== "boolean") {
    throw new Error("Invalid published metadata.");
  }
  if (draft !== undefined && typeof draft !== "boolean") {
    throw new Error("Invalid draft metadata.");
  }

  const visibility = optionalText(metadata.visibility, "visibility", 20)?.toLowerCase() ?? "public";
  const accessLevel = optionalText(metadata.access_level, "access level", 20)?.toLowerCase() ?? null;
  if (
    visibility !== "public" ||
    (accessLevel !== null && accessLevel !== "free") ||
    published === false ||
    draft === true
  ) {
    return { skipped: "not marked for public publication" };
  }

  const kind = inferredKind(wikiPath, metadata);
  const inferred = inferredCategorySlugs(wikiPath, kind);
  const categorySlug = optionalSlug(metadata.category_slug, "category slug") ?? inferred.categorySlug;
  const parentCategorySlug =
    optionalSlug(metadata.parent_category_slug, "parent category slug") ?? inferred.parentCategorySlug;
  if (categorySlug && !slugPattern.test(categorySlug)) throw new Error("Invalid category slug metadata.");
  if (parentCategorySlug && !slugPattern.test(parentCategorySlug)) {
    throw new Error("Invalid parent category slug metadata.");
  }
  if (kind === "category" && !categorySlug) throw new Error("Category pages require a category slug.");
  if (kind === "topic" && (!categorySlug || !parentCategorySlug)) {
    throw new Error("Topic pages require category_slug and parent_category_slug.");
  }

  const ebookId = optionalText(metadata.ebook_id, "ebook ID", 36);
  if (ebookId && !uuidPattern.test(ebookId)) throw new Error("Invalid ebook_id metadata.");
  if (ebookId && kind !== "ebook" && kind !== "chapter") {
    throw new Error("Only ebook and chapter pages may reference ebook_id.");
  }
  if ((kind === "ebook" || kind === "chapter") && !ebookId) {
    throw new Error("Ebook and chapter pages must reference an existing ebook_id.");
  }

  const orderValue = metadata.chapter_order;
  const inferredOrder = orderValue ?? inferredChapterOrder(wikiPath);
  let chapterOrder: number | null = null;
  if (kind === "chapter") {
    if (
      typeof inferredOrder !== "number" ||
      !Number.isInteger(inferredOrder) ||
      inferredOrder < 1 ||
      inferredOrder > 999
    ) {
      throw new Error("Chapter pages require a chapter_order or numbered Chapter-- page name.");
    }
    chapterOrder = inferredOrder;
  } else if (
    orderValue !== undefined &&
    (typeof orderValue !== "number" || !Number.isInteger(orderValue) || orderValue < 1 || orderValue > 999)
  ) {
    throw new Error("Invalid chapter_order metadata.");
  }

  const title =
    optionalText(metadata.title, "title", 200) ??
    parsed.content.match(/^#\s+(.+)$/m)?.[1]?.trim() ??
    humanizePageName(wikiPath);
  if (!title || title.length > 200) throw new Error("Wiki page title is missing or too long.");
  if ((kind === "category" || kind === "topic") && title.length > 80) {
    throw new Error("Category and topic titles must be 80 characters or fewer.");
  }
  if (kind === "ebook" && title.length > 160) {
    throw new Error("Ebook titles must be 160 characters or fewer.");
  }

  const outcomesValue = metadata.learning_outcomes;
  if (outcomesValue !== undefined && (!Array.isArray(outcomesValue) || outcomesValue.length > 20)) {
    throw new Error("Invalid learning_outcomes metadata.");
  }
  const learningOutcomes = (outcomesValue ?? []).map((outcome: unknown) => {
    if (typeof outcome !== "string" || !outcome.trim() || outcome.trim().length > 300) {
      throw new Error("Invalid learning_outcomes metadata.");
    }
    return outcome.trim();
  });

  const body = parsed.content.trim();
  if (Buffer.byteLength(body, "utf8") > 1048576) throw new Error("Wiki page exceeds the 1 MB limit.");
  const description = optionalText(metadata.description, "description", 2000);
  const summary = description ?? excerptFromMarkdown(body);

  return {
    page: {
      wiki_path: wikiPath.replace(/\.md$/i, ""),
      page_kind: kind,
      title,
      author: optionalText(metadata.author, "author", 160),
      summary,
      body_markdown: body,
      category_slug: categorySlug,
      category_name: optionalText(metadata.category_name, "category name", 120),
      parent_category_slug: parentCategorySlug,
      parent_category_name: optionalText(metadata.parent_category_name, "parent category name", 120),
      ebook_id: ebookId,
      chapter_order: chapterOrder,
      learning_outcomes: learningOutcomes,
    },
  };
}
