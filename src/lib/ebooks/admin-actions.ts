"use server";

import { revalidatePath } from "next/cache";
import { getAdminContext, type AdminContext } from "@/lib/auth/authorization";
import { validateStagedUpload } from "@/lib/ebooks/storage-validation";
import {
  categoryFormSchema,
  ebookFormSchema,
  slugFromName,
  type EbookActionState,
} from "@/lib/ebooks/validation";

function formString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function formBoolean(formData: FormData, key: string) {
  return formData.get(key) === "on" || formData.get(key) === "true";
}

function formInput(formData: FormData) {
  return {
    id: formString(formData, "id"),
    title: formString(formData, "title"),
    author: formString(formData, "author"),
    description: formString(formData, "description"),
    learningOutcomes: formString(formData, "learningOutcomes")
      .split(/\r?\n/)
      .map((outcome) => outcome.trim())
      .filter(Boolean),
    categoryId: formString(formData, "categoryId"),
    accessLevel: formString(formData, "accessLevel"),
    priceRupees: formString(formData, "priceRupees"),
    published: formBoolean(formData, "published"),
    filePath: formString(formData, "filePath"),
    coverPath: formString(formData, "coverPath"),
    removeCover: formBoolean(formData, "removeCover"),
  };
}

function refreshEbookRoutes() {
  revalidatePath("/admin");
  revalidatePath("/admin/ebooks");
  revalidatePath("/dashboard");
  revalidatePath("/ebooks");
}

export async function saveEbookAction(
  _state: EbookActionState,
  formData: FormData,
): Promise<EbookActionState> {
  const authorization = await getAdminContext();
  if (!authorization.authorized) return { error: "Admin access is required." };

  const parsed = ebookFormSchema.safeParse(formInput(formData));
  if (!parsed.success) {
    const fieldErrors: NonNullable<EbookActionState["fieldErrors"]> = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0];
      if (
        (field === "title" || field === "author" || field === "description" ||
          field === "learningOutcomes" || field === "categoryId" ||
          field === "accessLevel" || field === "priceRupees") &&
        !fieldErrors[field]
      ) {
        fieldErrors[field] = issue.message;
      }
    }
    return { error: "Please correct the ebook details.", fieldErrors };
  }

  const { supabase, user } = authorization.context;
  const input = parsed.data;
  const { data: existing, error: existingError } = await supabase
    .from("ebooks")
    .select("file_path,cover_path")
    .eq("id", input.id)
    .maybeSingle();

  if (existingError) {
    console.error("[admin:ebook-save] Could not load the current ebook", { code: existingError.code });
    return { error: "Unable to load this ebook. Please try again." };
  }

  if (input.categoryId) {
    const { data: category, error: categoryError } = await supabase
      .from("ebook_categories")
      .select("id")
      .eq("id", input.categoryId)
      .maybeSingle();
    if (categoryError || !category) return { error: "Choose an existing ebook category." };
  }

  const previousFilePath = existing?.file_path ?? null;
  const previousCoverPath = existing?.cover_path ?? null;
  const filePath = input.filePath || previousFilePath;
  const coverPath = input.coverPath || (input.removeCover ? null : previousCoverPath);
  if (!filePath) return { error: "Upload a PDF before saving this ebook.", fieldErrors: { file: "A PDF is required." } };

  try {
    if (input.filePath) {
      await validateStagedUpload(supabase, user.id, "ebook-files", input.filePath);
    }
    if (input.coverPath) {
      await validateStagedUpload(supabase, user.id, "ebook-covers", input.coverPath);
    }
  } catch (error) {
    console.error("[admin:ebook-save] Uploaded file validation failed", {
      message: error instanceof Error ? error.message : "Unknown validation error",
    });
    return { error: error instanceof Error ? error.message : "Unable to validate the uploaded file." };
  }

  const ebook = {
    title: input.title,
    author: input.author || null,
    description: input.description || null,
    learning_outcomes: input.learningOutcomes,
    category_id: input.categoryId || null,
    access_level: input.accessLevel,
    price_paise: input.priceRupees,
    published: input.published,
    file_path: filePath,
    cover_path: coverPath,
    updated_at: new Date().toISOString(),
  };

  const { error: saveError } = existing
    ? await supabase.from("ebooks").update(ebook).eq("id", input.id)
    : await supabase.from("ebooks").insert({ id: input.id, ...ebook });

  if (saveError) {
    console.error("[admin:ebook-save] Database write failed", { code: saveError.code });
    return { error: "Unable to save the ebook. Check the details and try again." };
  }

  const fileRemovals = [
    previousFilePath && previousFilePath !== filePath
      ? supabase.storage.from("ebook-files").remove([previousFilePath])
      : Promise.resolve(null),
    previousCoverPath && previousCoverPath !== coverPath
      ? supabase.storage.from("ebook-covers").remove([previousCoverPath])
      : Promise.resolve(null),
  ];
  const removals = await Promise.all(fileRemovals);
  if (removals.some((result) => result && result.error)) {
    console.error("[admin:ebook-save] Saved ebook but failed to remove a replaced storage object");
  }

  refreshEbookRoutes();
  return { message: "Ebook saved." };
}

export async function setEbookPublishedAction(
  _state: EbookActionState,
  formData: FormData,
): Promise<EbookActionState> {
  const authorization = await getAdminContext();
  if (!authorization.authorized) return { error: "Admin access is required." };
  const id = formString(formData, "id");
  const published = formBoolean(formData, "published");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    return { error: "Invalid ebook." };
  }

  const { data: ebook, error: getError } = await authorization.context.supabase
    .from("ebooks")
    .select("file_path")
    .eq("id", id)
    .maybeSingle();
  if (getError || !ebook) return { error: "Ebook not found." };
  if (published && !ebook.file_path) return { error: "Upload a PDF before publishing this ebook." };

  const { error } = await authorization.context.supabase
    .from("ebooks")
    .update({ published, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) {
    console.error("[admin:ebook-publish] Database update failed", { code: error.code });
    return { error: "Unable to update publishing status." };
  }
  refreshEbookRoutes();
  return { message: published ? "Ebook published." : "Ebook unpublished." };
}

export async function deleteEbookAction(
  _state: EbookActionState,
  formData: FormData,
): Promise<EbookActionState> {
  const authorization = await getAdminContext();
  if (!authorization.authorized) return { error: "Admin access is required." };
  const id = formString(formData, "id");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    return { error: "Invalid ebook." };
  }

  const { data: orders, error: ordersError } = await authorization.context.supabase
    .from("ebook_orders")
    .select("id")
    .eq("ebook_id", id)
    .limit(1);
  if (ordersError) return { error: "Unable to check this ebook's order history." };
  if (orders?.length) {
    return { error: "This ebook has order history. Unpublish it instead of deleting it." };
  }

  const { data: ebook, error: getError } = await authorization.context.supabase
    .from("ebooks")
    .select("file_path,cover_path")
    .eq("id", id)
    .maybeSingle();
  if (getError || !ebook) return { error: "Ebook not found." };

  const { error } = await authorization.context.supabase.from("ebooks").delete().eq("id", id);
  if (error) {
    console.error("[admin:ebook-delete] Database delete failed", { code: error.code });
    return { error: "Unable to delete this ebook." };
  }

  const removals = await Promise.all([
    ebook.file_path
      ? authorization.context.supabase.storage.from("ebook-files").remove([ebook.file_path])
      : Promise.resolve(null),
    ebook.cover_path
      ? authorization.context.supabase.storage.from("ebook-covers").remove([ebook.cover_path])
      : Promise.resolve(null),
  ]);
  if (removals.some((result) => result && result.error)) {
    console.error("[admin:ebook-delete] Deleted database row but failed to remove a storage object");
  }

  refreshEbookRoutes();
  return { message: "Ebook deleted." };
}

export async function createCategoryAction(
  _state: EbookActionState,
  formData: FormData,
): Promise<EbookActionState> {
  const authorization = await getAdminContext();
  if (!authorization.authorized) return { error: "Admin access is required." };
  return saveCategory(authorization.context.supabase, formData, false);
}

export async function updateCategoryAction(
  _state: EbookActionState,
  formData: FormData,
): Promise<EbookActionState> {
  const authorization = await getAdminContext();
  if (!authorization.authorized) return { error: "Admin access is required." };
  return saveCategory(authorization.context.supabase, formData, true);
}

async function saveCategory(
  supabase: AdminContext["supabase"],
  formData: FormData,
  update: boolean,
): Promise<EbookActionState> {
  const parsed = categoryFormSchema.safeParse({
    id: formString(formData, "id"),
    name: formString(formData, "name"),
    description: formString(formData, "description"),
    parentId: formString(formData, "parentId"),
  });
  if (!parsed.success) return { error: "Enter a valid category name and description." };

  const input = parsed.data;
  const nameSlug = slugFromName(input.name);
  if (!nameSlug) return { error: "Enter a category name with letters or numbers." };
  if (update && !input.id) return { error: "Choose an existing category to edit." };
  if (input.parentId && input.parentId === input.id) {
    return { error: "A category cannot be its own parent." };
  }

  let parentSlug = "";
  if (input.parentId) {
    const { data: parent, error: parentError } = await supabase
      .from("ebook_categories")
      .select("id,slug,parent_id")
      .eq("id", input.parentId)
      .maybeSingle();
    if (parentError || !parent) return { error: "Choose an existing main category." };
    if (parent.parent_id) return { error: "Subcategories must be placed under a main category." };
    parentSlug = parent.slug;
  }

  if (update) {
    const { data: current, error: currentError } = await supabase
      .from("ebook_categories")
      .select("id,parent_id")
      .eq("id", input.id)
      .maybeSingle();
    if (currentError || !current) return { error: "Category not found." };
    if (!current.parent_id && input.parentId) {
      const { data: children, error: childrenError } = await supabase
        .from("ebook_categories")
        .select("id")
        .eq("parent_id", input.id)
        .limit(1);
      if (childrenError) return { error: "Unable to check this category's subcategories." };
      if (children?.length) {
        return { error: "Move or delete its subcategories before making this a subcategory." };
      }
    }
  }

  const slug = [parentSlug, nameSlug].filter(Boolean).join("-");
  const values = {
    name: input.name,
    slug,
    description: input.description || null,
    parent_id: input.parentId || null,
  };
  const result = update
    ? await supabase.from("ebook_categories").update(values).eq("id", input.id)
    : await supabase.from("ebook_categories").insert(values);
  if (result.error) {
    if (result.error.code === "23505") return { error: "That category already exists under this parent." };
    console.error(`[admin:category-${update ? "update" : "create"}] Database write failed`, {
      code: result.error.code,
    });
    return { error: "Unable to save the category." };
  }

  revalidatePath("/admin");
  revalidatePath("/admin/categories");
  revalidatePath("/admin/ebooks");
  revalidatePath("/dashboard");
  revalidatePath("/ebooks");
  return { message: update ? "Category updated." : "Category created." };
}

export async function deleteCategoryAction(
  _state: EbookActionState,
  formData: FormData,
): Promise<EbookActionState> {
  const authorization = await getAdminContext();
  if (!authorization.authorized) return { error: "Admin access is required." };
  const id = formString(formData, "id");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    return { error: "Invalid category." };
  }

  const { data: children, error: childrenError } = await authorization.context.supabase
    .from("ebook_categories")
    .select("id")
    .eq("parent_id", id)
    .limit(1);
  if (childrenError) return { error: "Unable to check this category's subcategories." };
  if (children?.length) return { error: "Delete or move its subcategories before deleting this main category." };

  const { error } = await authorization.context.supabase.from("ebook_categories").delete().eq("id", id);
  if (error) {
    console.error("[admin:category-delete] Database delete failed", { code: error.code });
    return { error: "Unable to delete this category." };
  }
  revalidatePath("/admin");
  revalidatePath("/admin/categories");
  revalidatePath("/admin/ebooks");
  revalidatePath("/dashboard");
  revalidatePath("/ebooks");
  return { message: "Category deleted." };
}
