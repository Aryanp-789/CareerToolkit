"use client";

import { useActionState, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { saveEbookAction } from "@/lib/ebooks/admin-actions";
import type { EbookActionState } from "@/lib/ebooks/validation";
import { FormStatus } from "@/components/auth/FormField";

type CategoryOption = { id: string; name: string; parent_id: string | null };
type EbookInput = {
  id: string;
  title: string;
  author: string | null;
  description: string | null;
  learning_outcomes: string[];
  category_id: string | null;
  access_level: "free" | "restricted";
  price_paise: number;
  published: boolean;
  cover_path: string | null;
};

const initialState: EbookActionState = {};
const MAX_PDF_SIZE = 25 * 1024 * 1024;
const MAX_COVER_SIZE = 5 * 1024 * 1024;

function isFile(value: FormDataEntryValue | null): value is File {
  return value instanceof File && value.size > 0;
}

export function EbookAdminForm({
  categories,
  ebook,
}: {
  categories: CategoryOption[];
  ebook?: EbookInput;
}) {
  const saveOnce = useCallback(async (previousState: EbookActionState, formData: FormData): Promise<EbookActionState> => {
    const pdf = formData.get("pdf");
    const cover = formData.get("cover");
    const uploads: { bucket: "ebook-files" | "ebook-covers"; path: string }[] = [];
    let supabase: ReturnType<typeof createClient> | null = null;
    const cleanupUploads = async () => {
      const client = supabase;
      if (!client || !uploads.length) return;
      const results = await Promise.all(
        uploads.map(({ bucket, path }) => client.storage.from(bucket).remove([path])),
      );
      if (results.some((result) => result.error)) {
        console.error("[admin:ebook-form] Failed to remove a staged upload after save failure");
      }
    };

    try {
      supabase = createClient();
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (userError || !userData.user) return { error: "Sign in again before uploading files." };

      const idValue = formData.get("id");
      const ebookId = typeof idValue === "string" && idValue ? idValue : crypto.randomUUID();
      formData.set("id", ebookId);

      const selectedFiles = [
        [pdf, "ebook-files", "pdf", MAX_PDF_SIZE, "application/pdf"],
        [cover, "ebook-covers", "image", MAX_COVER_SIZE, "image"],
      ] as const;
      for (const [file, bucket, , maxSize, expectedType] of selectedFiles) {
        if (!isFile(file)) continue;
        if (file.size > maxSize) {
          return {
            error: bucket === "ebook-files"
              ? "The PDF must be no larger than 25 MiB."
              : "The cover image must be no larger than 5 MiB.",
          };
        }
        if (bucket === "ebook-files" && file.type !== expectedType) {
          return { error: "Choose a PDF file." };
        }
        if (bucket === "ebook-covers" && !["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
          return { error: "Choose a JPEG, PNG, or WebP cover image." };
        }
      }

      for (const [file, bucket, extension] of selectedFiles) {
        if (!isFile(file)) continue;
        const path = `staging/${userData.user.id}/${ebookId}/${crypto.randomUUID()}.${extension}`;
        const { error } = await supabase.storage.from(bucket).upload(path, file, {
          contentType: file.type,
          upsert: false,
        });
        if (error) throw new Error("Upload failed. Check the file and try again.");
        uploads.push({ bucket, path });
        formData.set(bucket === "ebook-files" ? "filePath" : "coverPath", path);
      }

      formData.delete("pdf");
      formData.delete("cover");
    } catch (error) {
      await cleanupUploads();
      console.error("[admin:ebook-form] Upload failed", {
        message: error instanceof Error ? error.message : "Unknown upload error",
      });
      return { error: error instanceof Error ? error.message : "Unable to upload the selected files." };
    }

    let result: EbookActionState;
    try {
      result = await saveEbookAction(previousState, formData);
    } catch (error) {
      console.error("[admin:ebook-form] Save request failed after upload", {
        name: error instanceof Error ? error.name : "UnknownError",
      });
      return { error: "Unable to confirm that the ebook was saved. Check the ebook list before retrying." };
    }
    if (result.error) await cleanupUploads();
    return result;
  }, []);

  const [state, action, pending] = useActionState(saveOnce, initialState);
  const mainCategories = categories.filter((category) => !category.parent_id);

  return (
    <form className="form admin-form" action={action} aria-busy={pending}>
      <input type="hidden" name="id" value={ebook?.id ?? ""} />
      <label>
        <span>Title</span>
        <input name="title" defaultValue={ebook?.title ?? ""} required maxLength={160} />
        {state.fieldErrors?.title ? <small className="form-error">{state.fieldErrors.title}</small> : null}
      </label>
      <label>
        <span>Author</span>
        <input name="author" defaultValue={ebook?.author ?? ""} maxLength={160} />
        {state.fieldErrors?.author ? <small className="form-error">{state.fieldErrors.author}</small> : null}
      </label>
      <label>
        <span>Description</span>
        <textarea name="description" defaultValue={ebook?.description ?? ""} rows={4} maxLength={5000} />
        {state.fieldErrors?.description ? <small className="form-error">{state.fieldErrors.description}</small> : null}
      </label>
      <label>
        <span>Learning outcomes (one per line, up to 20)</span>
        <textarea
          name="learningOutcomes"
          defaultValue={ebook?.learning_outcomes.join("\n") ?? ""}
          rows={5}
          maxLength={6000}
        />
        {state.fieldErrors?.learningOutcomes
          ? <small className="form-error">{state.fieldErrors.learningOutcomes}</small>
          : null}
      </label>
      <label>
        <span>Main category or subcategory</span>
        <select name="categoryId" defaultValue={ebook?.category_id ?? ""}>
          <option value="">Uncategorized</option>
          {mainCategories.map((mainCategory) => (
            <optgroup key={mainCategory.id} label={mainCategory.name}>
              <option value={mainCategory.id}>{mainCategory.name} (main category)</option>
              {categories
                .filter((category) => category.parent_id === mainCategory.id)
                .map((category) => (
                  <option key={category.id} value={category.id}>{category.name}</option>
                ))}
            </optgroup>
          ))}
        </select>
      </label>
      <div className="admin-form-row">
        <label>
          <span>Access</span>
          <select name="accessLevel" defaultValue={ebook?.access_level ?? "free"}>
            <option value="free">Free</option>
            <option value="restricted">Restricted (paid)</option>
          </select>
        </label>
        <label>
          <span>Price (INR)</span>
          <input
              name="priceRupees"
            type="number"
            min="0"
            step="1"
            defaultValue={(ebook?.price_paise ?? 0) / 100}
            required
          />
          <small>Enter whole rupees; the server stores paise.</small>
        </label>
      </div>
      <label>
        <span>PDF file {ebook ? "(optional to keep current file)" : ""}</span>
        <input name="pdf" type="file" accept="application/pdf,.pdf" required={!ebook} />
      </label>
      <label>
        <span>Cover image (optional)</span>
        <input name="cover" type="file" accept="image/jpeg,image/png,image/webp" />
      </label>
      {ebook?.cover_path ? (
        <label className="admin-checkbox">
          <input type="checkbox" name="removeCover" />
          <span>Remove existing cover</span>
        </label>
      ) : null}
      <label className="admin-checkbox">
        <input type="checkbox" name="published" defaultChecked={ebook?.published ?? false} />
        <span>Published and visible in the user library</span>
      </label>
      <FormStatus error={state.error} message={state.message} />
      <button className="btn" type="submit" disabled={pending}>
        {pending ? "Uploading and saving..." : ebook ? "Save ebook" : "Create ebook"}
      </button>
    </form>
  );
}
