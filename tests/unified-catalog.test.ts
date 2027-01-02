import { describe, expect, it } from "vitest";
import type { EbookLibraryCategory, EbookLibraryItem } from "@/lib/ebooks/catalog";
import { parseR2EbookObjectKey } from "@/lib/ebooks/r2-catalog";
import {
  buildUnifiedLibraryEntries,
  filterUnifiedLibraryEntries,
} from "@/lib/ebooks/unified-catalog";

const categories: EbookLibraryCategory[] = [
  { id: "web-main", name: "Web Development", parentId: null },
  { id: "react", name: "React", parentId: "web-main" },
  { id: "language-main", name: "Programming Languages", parentId: null },
  { id: "python", name: "Python", parentId: "language-main" },
  { id: "testing-main", name: "Software Testing and QA", parentId: null },
  { id: "manual-testing", name: "Manual Testing", parentId: "testing-main" },
];

const publishedReactEbook: EbookLibraryItem & { hasAccess: boolean } = {
  id: "supabase-react",
  title: "React Interview Guide",
  author: "CareerToolkit",
  description: "A React preparation ebook.",
  learningOutcomes: ["React components"],
  pricePaise: 0,
  accessLevel: "free",
  categoryId: "react",
  categoryName: "Web Development / React",
  mainCategoryId: "web-main",
  mainCategoryName: "Web Development",
  subcategoryId: "react",
  subcategoryName: "React",
  coverUrl: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  hasAccess: true,
};

function note(key: string) {
  const parsed = parseR2EbookObjectKey(key);
  if (!parsed) throw new Error(`Invalid test fixture key: ${key}`);
  return parsed;
}

describe("Unified Supabase and Cloud Notes catalog", () => {
  const { entries, categories: mergedCategories } = buildUnifiedLibraryEntries(
    [publishedReactEbook],
    [
      note("ebooks/Web_Development/React/React_notes.txt"),
      note("ebooks/Web_Development/React/React_Advanced.pdf"),
      note("ebooks/Web_Development/React/React_Reference.docx"),
      note("ebooks/Programming_Languages/Python/Python_notes.txt"),
      note("ebooks/Software_Testing_and_QA/Manual_Testing/Manual_Testing_notes.txt"),
    ],
    categories,
  );

  it("keeps Supabase ebooks and discovered R2 notes together as distinct sources", () => {
    expect(entries.map((entry) => entry.source)).toEqual([
      "supabase",
      "cloud-notes",
      "cloud-notes",
      "cloud-notes",
      "cloud-notes",
      "cloud-notes",
    ]);
  });

  it("searches across both sources and preserves source-specific duplicates", () => {
    const reactResults = filterUnifiedLibraryEntries(entries, "React", "", "", "all");
    expect(reactResults.map((entry) => entry.source)).toEqual([
      "supabase",
      "cloud-notes",
      "cloud-notes",
      "cloud-notes",
    ]);
    expect(filterUnifiedLibraryEntries(entries, "Python", "", "", "all"))
      .toHaveLength(1);
    expect(filterUnifiedLibraryEntries(entries, "Manual Testing", "", "", "all"))
      .toHaveLength(1);
    expect(filterUnifiedLibraryEntries(entries, "docx", "", "", "all"))
      .toHaveLength(1);
  });

  it("applies the existing main and subcategory filters to R2 items", () => {
    const filtered = filterUnifiedLibraryEntries(entries, "", "testing-main", "manual-testing", "all");
    expect(filtered).toHaveLength(1);
    expect(filtered[0].source).toBe("cloud-notes");
  });

  it("offers dynamically discovered categories alongside Supabase categories", () => {
    expect(mergedCategories.some((category) => category.name === "Database Technologies")).toBe(false);
    expect(mergedCategories.some((category) => category.name === "Web Development" && !category.parentId))
      .toBe(true);
    expect(mergedCategories.some((category) => category.name === "React" && category.parentId === "web-main"))
      .toBe(true);
  });
});
