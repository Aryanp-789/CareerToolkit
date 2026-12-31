import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

export type WikiLearningResource = {
  wikiPath: string;
  title: string;
  author: string | null;
  summary: string | null;
  learningOutcomes: string[];
  pageKind: "article" | "topic";
  categorySlug: string | null;
  categoryName: string | null;
  parentCategorySlug: string | null;
  parentCategoryName: string | null;
  updatedAt: string;
};

export type WikiLearningCategory = {
  slug: string;
  name: string;
  parentSlug: string | null;
};

export type WikiLibraryResult = {
  resources: WikiLearningResource[];
  categories: WikiLearningCategory[];
  syncedAt: string | null;
  migrationRequired: boolean;
};

export type WikiEbookContent = {
  article: { wikiPath: string; title: string; bodyMarkdown: string } | null;
  chapters: Array<{
    wikiPath: string;
    title: string;
    bodyMarkdown: string;
    chapterOrder: number;
  }>;
};

type SyncStateRow = { current_snapshot_id: string | null; updated_at: string };
type WikiPageRow = {
  wiki_path: string;
  page_kind: "article" | "category" | "topic" | "ebook" | "chapter";
  title: string;
  author: string | null;
  summary: string | null;
  body_markdown?: string;
  category_slug: string | null;
  category_name: string | null;
  parent_category_slug: string | null;
  parent_category_name: string | null;
  ebook_id: string | null;
  chapter_order: number | null;
  updated_at: string;
  learning_outcomes?: string[];
};

function isWikiMigrationMissing(code: string | undefined) {
  return code === "42P01" || code === "PGRST202" || code === "PGRST205";
}

function logWikiReadFailure(area: string, error: { code?: string }) {
  console.error(`[ebooks:wiki-${area}] Supabase query failed`, { code: error.code });
}

async function loadCurrentSnapshot(supabase: SupabaseClient) {
  const { data, error } = await supabase
    .from("ebook_wiki_sync_state")
    .select("current_snapshot_id,updated_at")
    .eq("id", true)
    .maybeSingle();

  if (error) {
    if (isWikiMigrationMissing(error.code)) return { migrationRequired: true as const, state: null };
    logWikiReadFailure("catalog", error);
    throw new Error("Unable to load Wiki learning content.");
  }
  return { migrationRequired: false as const, state: data as SyncStateRow | null };
}

export async function loadWikiLearningLibrary(supabase: SupabaseClient): Promise<WikiLibraryResult> {
  const { migrationRequired, state } = await loadCurrentSnapshot(supabase);
  if (migrationRequired) {
    return { resources: [], categories: [], syncedAt: null, migrationRequired: true };
  }
  if (!state?.current_snapshot_id) {
    return { resources: [], categories: [], syncedAt: null, migrationRequired: false };
  }

  const { data, error } = await supabase
    .from("ebook_wiki_pages")
    .select(
      "wiki_path,page_kind,title,author,summary,learning_outcomes,category_slug,category_name,parent_category_slug,parent_category_name,ebook_id,chapter_order,updated_at",
    )
    .eq("snapshot_id", state.current_snapshot_id)
    .order("title");
  if (error) {
    if (isWikiMigrationMissing(error.code)) {
      return { resources: [], categories: [], syncedAt: null, migrationRequired: true };
    }
    logWikiReadFailure("catalog", error);
    throw new Error("Unable to load Wiki learning content.");
  }

  const rows = (data ?? []) as WikiPageRow[];
  const categoryRows = rows.filter((row) => row.page_kind === "category" || row.page_kind === "topic");
  const categoryBySlug = new Map<string, WikiLearningCategory>();
  for (const row of categoryRows) {
    if (!row.category_slug) continue;
    categoryBySlug.set(row.category_slug, {
      slug: row.category_slug,
      name: row.category_name ?? row.title,
      parentSlug: row.page_kind === "topic" ? row.parent_category_slug : null,
    });
  }
  for (const row of rows) {
    if (row.parent_category_slug && !categoryBySlug.has(row.parent_category_slug)) {
      categoryBySlug.set(row.parent_category_slug, {
        slug: row.parent_category_slug,
        name: row.parent_category_name ?? row.parent_category_slug,
        parentSlug: null,
      });
    }
    if (row.category_slug && !categoryBySlug.has(row.category_slug)) {
      categoryBySlug.set(row.category_slug, {
        slug: row.category_slug,
        name: row.category_name ?? row.category_slug,
        parentSlug: row.parent_category_slug,
      });
    }
  }

  const resources = rows
    .filter((row): row is WikiPageRow & { page_kind: "article" | "topic" } =>
      row.page_kind === "article" || row.page_kind === "topic",
    )
    .map((row): WikiLearningResource => {
      const currentCategory = row.category_slug ? categoryBySlug.get(row.category_slug) : undefined;
      const parentSlug = row.parent_category_slug ?? currentCategory?.parentSlug ?? null;
      const parentCategory = parentSlug ? categoryBySlug.get(parentSlug) : undefined;
      return {
        wikiPath: row.wiki_path,
        title: row.title,
        author: row.author,
        summary: row.summary,
        learningOutcomes: row.learning_outcomes ?? [],
        pageKind: row.page_kind,
        categorySlug: row.category_slug,
        categoryName: row.category_name ?? currentCategory?.name ?? null,
        parentCategorySlug: parentSlug,
        parentCategoryName: row.parent_category_name ?? parentCategory?.name ?? null,
        updatedAt: row.updated_at,
      };
    });

  return {
    resources,
    categories: [...categoryBySlug.values()].sort((left, right) => left.name.localeCompare(right.name)),
    syncedAt: state.updated_at,
    migrationRequired: false,
  };
}

export async function loadWikiEbookContent(
  supabase: SupabaseClient,
  ebookId: string,
): Promise<WikiEbookContent | null> {
  const { migrationRequired, state } = await loadCurrentSnapshot(supabase);
  if (migrationRequired || !state?.current_snapshot_id) return null;

  const { data, error } = await supabase
    .from("ebook_wiki_pages")
    .select("wiki_path,page_kind,title,body_markdown,chapter_order")
    .eq("snapshot_id", state.current_snapshot_id)
    .eq("ebook_id", ebookId)
    .in("page_kind", ["ebook", "chapter"])
    .order("chapter_order", { ascending: true });

  if (error) {
    if (isWikiMigrationMissing(error.code)) return null;
    logWikiReadFailure("ebook", error);
    throw new Error("Unable to load this ebook's Wiki learning content.");
  }

  const rows = (data ?? []) as Array<{
    wiki_path: string;
    page_kind: "ebook" | "chapter";
    title: string;
    body_markdown: string;
    chapter_order: number | null;
  }>;
  const article = rows.find((row) => row.page_kind === "ebook");
  const chapters = rows
    .filter((row): row is typeof row & { chapter_order: number } =>
      row.page_kind === "chapter" && row.chapter_order !== null,
    )
    .map((row) => ({
      wikiPath: row.wiki_path,
      title: row.title,
      bodyMarkdown: row.body_markdown,
      chapterOrder: row.chapter_order,
    }));

  if (!article && !chapters.length) return null;
  return {
    article: article
      ? { wikiPath: article.wiki_path, title: article.title, bodyMarkdown: article.body_markdown }
      : null,
    chapters,
  };
}

export async function loadWikiPage(supabase: SupabaseClient, wikiPath: string) {
  const { migrationRequired, state } = await loadCurrentSnapshot(supabase);
  if (migrationRequired || !state?.current_snapshot_id) return null;

  const { data, error } = await supabase
    .from("ebook_wiki_pages")
    .select(
      "wiki_path,page_kind,title,author,summary,body_markdown,category_slug,category_name,parent_category_slug,parent_category_name,updated_at",
    )
    .eq("snapshot_id", state.current_snapshot_id)
    .eq("wiki_path", wikiPath)
    .maybeSingle();
  if (error) {
    if (isWikiMigrationMissing(error.code)) return null;
    logWikiReadFailure("detail", error);
    throw new Error("Unable to load this Wiki page.");
  }
  if (!data) return null;
  const row = data as WikiPageRow;
  return {
    wikiPath: row.wiki_path,
    pageKind: row.page_kind,
    title: row.title,
    author: row.author,
    summary: row.summary,
    bodyMarkdown: row.body_markdown ?? "",
    categorySlug: row.category_slug,
    categoryName: row.category_name,
    parentCategorySlug: row.parent_category_slug,
    parentCategoryName: row.parent_category_name,
    updatedAt: row.updated_at,
  };
}
