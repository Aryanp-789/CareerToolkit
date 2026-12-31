export function formatWikiTitle(title: string) {
  return title
    .trim()
    .replace(/^#{1,6}\s+/, "")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/__(.+?)__/g, "$1")
    .trim();
}

export function formatWikiSummary(summary: string | null) {
  const value = summary?.trim();
  if (!value || /^<\/?[a-z][^>]*>/i.test(value)) return null;
  return value;
}
