export function wikiDetailHref(wikiPath: string) {
  return `/ebooks/wiki/${encodeURIComponent(wikiPath)}`;
}

export function wikiRouteSlugCandidates(slug: string): string[] {
  try {
    const decoded = decodeURIComponent(slug);
    return decoded === slug ? [slug] : [slug, decoded];
  } catch {
    return [slug];
  }
}

export function isPublicWikiDetailPage<T extends { pageKind: string }>(
  page: T | null | undefined,
): page is T & { pageKind: "article" | "topic" } {
  return page?.pageKind === "article" || page?.pageKind === "topic";
}
