import type { SupabaseClient } from "@supabase/supabase-js";

export type EbookAccessLevel = "free" | "restricted";

export type EbookLibraryCategory = {
  id: string;
  name: string;
  parentId: string | null;
};

export type EbookLibraryItem = {
  id: string;
  title: string;
  author: string | null;
  description: string;
  learningOutcomes: string[];
  pricePaise: number;
  accessLevel: EbookAccessLevel;
  categoryId: string | null;
  categoryName: string | null;
  mainCategoryId: string | null;
  mainCategoryName: string | null;
  subcategoryId: string | null;
  subcategoryName: string | null;
  coverUrl: string | null;
  createdAt: string;
};

export async function loadPublishedEbookCatalog(supabase: SupabaseClient) {
  const [ebookResult, categoryResult] = await Promise.all([
    supabase
      .from("ebooks")
      .select("id,title,author,description,learning_outcomes,price_paise,access_level,category_id,cover_path,created_at")
      .eq("published", true)
      .order("created_at", { ascending: false }),
    supabase.from("ebook_categories").select("id,name,parent_id").order("name"),
  ]);

  if (ebookResult.error || categoryResult.error) {
    if (ebookResult.error) {
      console.error("[ebooks:catalog] Ebook query failed", {
        code: ebookResult.error.code,
        message: ebookResult.error.message,
        details: ebookResult.error.details,
        hint: ebookResult.error.hint,
      });
    }
    if (categoryResult.error) {
      console.error("[ebooks:catalog] Category query failed", {
        code: categoryResult.error.code,
        message: categoryResult.error.message,
        details: categoryResult.error.details,
        hint: categoryResult.error.hint,
      });
    }
    throw new Error("Unable to load the ebook library.");
  }

  const categories: EbookLibraryCategory[] = (categoryResult.data ?? []).map((category) => ({
    id: category.id,
    name: category.name,
    parentId: category.parent_id,
  }));
  const categoryById = new Map(categories.map((category) => [category.id, category]));

  const ebooks: EbookLibraryItem[] = (ebookResult.data ?? []).map((ebook) => {
    if (ebook.access_level !== "free" && ebook.access_level !== "restricted") {
      throw new Error(`Ebook ${ebook.id} has an unsupported access level.`);
    }

    const category = ebook.category_id ? categoryById.get(ebook.category_id) : undefined;
    const parent = category?.parentId ? categoryById.get(category.parentId) : undefined;
    const mainCategory = parent ?? category;
    const categoryName = category
      ? parent ? `${parent.name} / ${category.name}` : category.name
      : null;

    return {
      id: ebook.id,
      title: ebook.title,
      author: ebook.author,
      description: ebook.description ?? "",
      learningOutcomes: ebook.learning_outcomes ?? [],
      pricePaise: ebook.price_paise,
      accessLevel: ebook.access_level,
      categoryId: category?.id ?? null,
      categoryName,
      mainCategoryId: mainCategory?.id ?? null,
      mainCategoryName: mainCategory?.name ?? null,
      subcategoryId: parent ? category?.id ?? null : null,
      subcategoryName: parent ? category?.name ?? null : null,
      coverUrl: ebook.cover_path
        ? supabase.storage.from("ebook-covers").getPublicUrl(ebook.cover_path).data.publicUrl
        : null,
      createdAt: ebook.created_at,
    };
  });

  return { ebooks, categories };
}
