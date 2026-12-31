"use server";

import { revalidatePath } from "next/cache";
import { getAdminContext } from "@/lib/auth/authorization";
import { validateStagedUpload } from "@/lib/ebooks/storage-validation";
import { ebookFormSchema, slugFromName, type EbookActionState } from "@/lib/ebooks/validation";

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
    description: formString(formData, "description"),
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
        (field === "title" || field === "description" || field === "categoryId" ||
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
    description: input.description || null,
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
  const name = formString(formData, "name").trim();
  const slug = slugFromName(name);
  if (!name || name.length > 80 || !slug) return { error: "Enter a category name with letters or numbers." };

  const { error } = await authorization.context.supabase.from("ebook_categories").insert({ name, slug });
  if (error) {
    if (error.code === "23505") return { error: "That category name already exists." };
    console.error("[admin:category-create] Database insert failed", { code: error.code });
    return { error: "Unable to create the category." };
  }
  revalidatePath("/admin");
  revalidatePath("/admin/categories");
  revalidatePath("/dashboard");
  return { message: "Category created." };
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

  const { error } = await authorization.context.supabase.from("ebook_categories").delete().eq("id", id);
  if (error) {
    console.error("[admin:category-delete] Database delete failed", { code: error.code });
    return { error: "Unable to delete this category." };
  }
  revalidatePath("/admin");
  revalidatePath("/admin/categories");
  revalidatePath("/admin/ebooks");
  revalidatePath("/dashboard");
  return { message: "Category deleted." };
}
