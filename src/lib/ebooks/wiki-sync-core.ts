import {
  parseWikiPage,
  type WikiPageRecord,
  type WikiParseResult,
} from "@/lib/ebooks/wiki-parser";

export type WikiSourceFile = { wikiPath: string; content: string };
export type ExistingEbook = {
  id: string;
  accessLevel: "free" | "restricted";
  published: boolean;
};
export type ParsedWikiSourceFile = { wikiPath: string; result: WikiParseResult };
export type WikiPageDiagnostic = { wikiPath: string; reason: string };
export type WikiDuplicateSlugDiagnostic = {
  wikiPath: string;
  duplicateOf: string;
  slug: string;
};
export type WikiSyncDiagnostics = {
  discoveredPages: number;
  importedPages: number;
  skippedPages: WikiPageDiagnostic[];
  failedPages: WikiPageDiagnostic[];
  duplicateSlugs: WikiDuplicateSlugDiagnostic[];
  invalidPageTypes: WikiPageDiagnostic[];
};
export type WikiSourceAnalysis = {
  parsedFiles: ParsedWikiSourceFile[];
  diagnostics: WikiSyncDiagnostics;
};

export class WikiPageParseError extends Error {
  constructor(wikiPath: string, reason: string) {
    super(`${wikiPath}: ${reason}`);
    this.name = "WikiPageParseError";
  }
}

export type WikiSnapshotPreparation = {
  pages: WikiPageRecord[];
  skipped: Array<{ wikiPath: string; reason: string }>;
};

export function parseWikiSourceFiles(files: WikiSourceFile[]): ParsedWikiSourceFile[] {
  return files.map((file) => {
    try {
      return { wikiPath: file.wikiPath, result: parseWikiPage(file.wikiPath, file.content) };
    } catch (error) {
      const message = error instanceof Error ? error.message : "Invalid Wiki page metadata.";
      throw new WikiPageParseError(file.wikiPath, message);
    }
  });
}

export function analyzeWikiSourceFiles(files: WikiSourceFile[]): WikiSourceAnalysis {
  const parsedFiles: ParsedWikiSourceFile[] = [];
  const diagnostics: WikiSyncDiagnostics = {
    discoveredPages: files.length,
    importedPages: 0,
    skippedPages: [],
    failedPages: [],
    duplicateSlugs: [],
    invalidPageTypes: [],
  };
  const slugs = new Map<string, string>();

  for (const file of files) {
    const slug = file.wikiPath.replace(/\.md$/i, "");
    const normalizedSlug = slug.normalize("NFC").toLowerCase();
    const firstPath = slugs.get(normalizedSlug);
    if (firstPath) {
      diagnostics.duplicateSlugs.push({
        wikiPath: file.wikiPath,
        duplicateOf: firstPath,
        slug,
      });
      continue;
    }
    slugs.set(normalizedSlug, file.wikiPath);

    try {
      const result = parseWikiPage(file.wikiPath, file.content);
      parsedFiles.push({ wikiPath: file.wikiPath, result });
      if ("skipped" in result) diagnostics.skippedPages.push({ wikiPath: file.wikiPath, reason: result.skipped });
    } catch (error) {
      const reason = error instanceof Error ? error.message : "Invalid Wiki page.";
      const failure = { wikiPath: file.wikiPath, reason };
      diagnostics.failedPages.push(failure);
      if (/kind metadata|page kind/i.test(reason)) {
        diagnostics.invalidPageTypes.push(failure);
      }
    }
  }

  return { parsedFiles, diagnostics };
}

export function prepareWikiSnapshot(
  parsedFiles: ParsedWikiSourceFile[],
  ebooks: Map<string, ExistingEbook>,
): WikiSnapshotPreparation {
  const pages: WikiPageRecord[] = [];
  const skipped: WikiSnapshotPreparation["skipped"] = [];

  for (const file of parsedFiles) {
    const parsed = file.result;
    if ("skipped" in parsed) {
      if (!skipped.some((item) => item.wikiPath === file.wikiPath)) {
        skipped.push({ wikiPath: file.wikiPath, reason: parsed.skipped });
      }
      continue;
    }

    const page = parsed.page;
    if (page.ebook_id) {
      const ebook = ebooks.get(page.ebook_id);
      if (!ebook) {
        skipped.push({ wikiPath: file.wikiPath, reason: "ebook_id does not match an existing ebook" });
        continue;
      }
      if (!ebook.published) {
        skipped.push({ wikiPath: file.wikiPath, reason: "ebook is not published" });
        continue;
      }
      if (ebook.accessLevel !== "free") {
        skipped.push({ wikiPath: file.wikiPath, reason: "restricted ebooks cannot receive public Wiki content" });
        continue;
      }
    }

    pages.push(page);
  }

  if (pages.length === 0) throw new Error("No public Wiki pages were eligible to publish.");
  return { pages, skipped };
}
