import type { EbookLibraryCategory, EbookLibraryItem } from "@/lib/ebooks/catalog";
import type { R2EbookNote } from "@/lib/ebooks/r2-catalog";

export type PublishedLibraryItem = EbookLibraryItem & { hasAccess: boolean };
export type CloudNotesLibraryItem = R2EbookNote & {
  categoryId: string;
  categoryDisplayName: string;
  mainCategoryId: string;
  mainCategoryName: string;
  subcategoryId: string;
  subcategoryName: string;
};

export type UnifiedLibraryEntry =
  | { source: "supabase"; item: PublishedLibraryItem }
  | { source: "cloud-notes"; item: CloudNotesLibraryItem };

export type LibraryAccessFilter = "all" | "free" | "restricted";

function normalizeCategoryName(value: string) {
  return value.toLocaleLowerCase().replace(/[^a-z0-9]/g, "");
}

export function buildUnifiedLibraryEntries(
  ebooks: PublishedLibraryItem[],
  notes: R2EbookNote[],
  categories: EbookLibraryCategory[],
) {
  const mergedCategories = [...categories];
  const cloudItems = notes.map((note): CloudNotesLibraryItem => {
    let mainCategory = mergedCategories.find(
      (category) =>
        !category.parentId
        && normalizeCategoryName(category.name) === normalizeCategoryName(note.categoryName),
    );
    if (!mainCategory) {
      mainCategory = {
        id: `r2-main:${note.categoryFolder}`,
        name: note.categoryName,
        parentId: null,
      };
      mergedCategories.push(mainCategory);
    }

    let subcategory = mergedCategories.find(
      (category) =>
        category.parentId === mainCategory.id
        && normalizeCategoryName(category.name) === normalizeCategoryName(note.technologyName),
    );
    if (!subcategory) {
      const id = `r2-sub:${note.categoryFolder}/${note.technologyFolder}`;
      subcategory = mergedCategories.find((category) => category.id === id);
      if (!subcategory) {
        subcategory = { id, name: note.technologyName, parentId: mainCategory.id };
        mergedCategories.push(subcategory);
      }
    }

    return {
      ...note,
      categoryId: subcategory.id,
      categoryDisplayName: `${mainCategory.name} / ${note.technologyName}`,
      mainCategoryId: mainCategory.id,
      mainCategoryName: mainCategory.name,
      subcategoryId: subcategory.id,
      subcategoryName: subcategory.name,
    };
  });

  return {
    categories: mergedCategories,
    entries: [
      ...ebooks.map((item): UnifiedLibraryEntry => ({ source: "supabase", item })),
      ...cloudItems.map((item): UnifiedLibraryEntry => ({ source: "cloud-notes", item })),
    ],
  };
}

export function filterUnifiedLibraryEntries(
  entries: UnifiedLibraryEntry[],
  query: string,
  mainCategoryId: string,
  subcategoryId: string,
  accessFilter: LibraryAccessFilter,
) {
  const normalizedQuery = query.trim().toLocaleLowerCase();
  return entries.filter((entry) => {
    const searchableText = entry.source === "supabase"
      ? [
        entry.item.title,
        entry.item.author ?? "",
        entry.item.description,
        entry.item.categoryName ?? "",
        entry.item.mainCategoryName ?? "",
        entry.item.subcategoryName ?? "",
        ...entry.item.learningOutcomes,
      ].join(" ")
      : [
        entry.item.title,
        entry.item.filename,
        entry.item.technologyName,
        entry.item.description,
        entry.item.categoryDisplayName,
      ].join(" ");
    const matchesQuery = !normalizedQuery || searchableText.toLocaleLowerCase().includes(normalizedQuery);
    const matchesMain = !mainCategoryId || entry.item.mainCategoryId === mainCategoryId;
    const matchesSubcategory = !subcategoryId || entry.item.subcategoryId === subcategoryId;
    const matchesAccess = accessFilter === "all"
      || (entry.source === "cloud-notes"
        ? accessFilter === "free"
        : entry.item.accessLevel === accessFilter);
    return matchesQuery && matchesMain && matchesSubcategory && matchesAccess;
  });
}
