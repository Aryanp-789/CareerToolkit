"use client";

import { useActionState } from "react";
import { FormStatus } from "@/components/auth/FormField";
import {
  createCategoryAction,
  deleteCategoryAction,
  updateCategoryAction,
} from "@/lib/ebooks/admin-actions";
import type { EbookActionState } from "@/lib/ebooks/validation";

const initialState: EbookActionState = {};

export type CategoryRecord = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  parent_id: string | null;
};

export function CategoryEditForm({
  categories,
  category,
}: {
  categories: CategoryRecord[];
  category?: CategoryRecord;
}) {
  const actionToRun = category ? updateCategoryAction : createCategoryAction;
  const [state, action, pending] = useActionState(actionToRun, initialState);
  const mainCategories = categories.filter((item) => !item.parent_id && item.id !== category?.id);

  return (
    <form className="form admin-form category-edit-form" action={action}>
      <input type="hidden" name="id" value={category?.id ?? ""} />
      <label>
        <span>{category ? "Category name" : "New category name"}</span>
        <input name="name" defaultValue={category?.name ?? ""} required maxLength={80} />
      </label>
      <label>
        <span>Description</span>
        <textarea name="description" defaultValue={category?.description ?? ""} rows={2} maxLength={2000} />
      </label>
      <label>
        <span>Parent category</span>
        <select name="parentId" defaultValue={category?.parent_id ?? ""}>
          <option value="">Main category</option>
          {mainCategories.map((mainCategory) => (
            <option key={mainCategory.id} value={mainCategory.id}>{mainCategory.name}</option>
          ))}
        </select>
      </label>
      <FormStatus error={state.error} message={state.message} />
      <button className={category ? "btn secondary" : "btn"} type="submit" disabled={pending}>
        {pending ? "Saving..." : category ? "Save category" : "Add category"}
      </button>
    </form>
  );
}

export function CategoryDeleteForm({ id, name }: { id: string; name: string }) {
  const [state, action, pending] = useActionState(deleteCategoryAction, initialState);
  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (!window.confirm(
          `Delete category "${name}"? Assigned ebooks will become uncategorized. Main categories with subcategories must be emptied first.`,
        )) event.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button className="btn danger" type="submit" disabled={pending}>{pending ? "Deleting..." : "Delete"}</button>
      <FormStatus error={state.error} message={state.message} />
    </form>
  );
}
