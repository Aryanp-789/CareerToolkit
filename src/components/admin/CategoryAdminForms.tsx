"use client";

import { useActionState } from "react";
import { FormStatus } from "@/components/auth/FormField";
import { createCategoryAction, deleteCategoryAction } from "@/lib/ebooks/admin-actions";
import type { EbookActionState } from "@/lib/ebooks/validation";

const initialState: EbookActionState = {};

export function CategoryCreateForm() {
  const [state, action, pending] = useActionState(createCategoryAction, initialState);
  return (
    <form className="form admin-form" action={action}>
      <label>
        <span>Category name</span>
        <input name="name" required maxLength={80} />
      </label>
      <FormStatus error={state.error} message={state.message} />
      <button className="btn" type="submit" disabled={pending}>{pending ? "Adding..." : "Add category"}</button>
    </form>
  );
}

export function CategoryDeleteForm({ id, name }: { id: string; name: string }) {
  const [state, action, pending] = useActionState(deleteCategoryAction, initialState);
  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (!window.confirm(`Delete category "${name}"? Ebooks will become uncategorized.`)) event.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button className="btn danger" type="submit" disabled={pending}>{pending ? "Deleting..." : "Delete"}</button>
      <FormStatus error={state.error} message={state.message} />
    </form>
  );
}
