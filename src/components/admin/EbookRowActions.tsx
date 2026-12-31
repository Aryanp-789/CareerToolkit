"use client";

import { useActionState } from "react";
import { FormStatus } from "@/components/auth/FormField";
import { deleteEbookAction, setEbookPublishedAction } from "@/lib/ebooks/admin-actions";
import type { EbookActionState } from "@/lib/ebooks/validation";

const initialState: EbookActionState = {};

export function EbookRowActions({
  id,
  title,
  published,
}: {
  id: string;
  title: string;
  published: boolean;
}) {
  const [publishState, publishAction, publishPending] = useActionState(setEbookPublishedAction, initialState);
  const [deleteState, deleteAction, deletePending] = useActionState(deleteEbookAction, initialState);

  return (
    <div className="admin-row-actions">
      <form action={publishAction}>
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="published" value={String(!published)} />
        <button className="btn secondary" type="submit" disabled={publishPending}>
          {publishPending ? "Saving..." : published ? "Unpublish" : "Publish"}
        </button>
        <FormStatus error={publishState.error} message={publishState.message} />
      </form>
      <form
        action={deleteAction}
        onSubmit={(event) => {
          if (!window.confirm(`Delete "${title}"? This cannot be undone.`)) event.preventDefault();
        }}
      >
        <input type="hidden" name="id" value={id} />
        <button className="btn danger" type="submit" disabled={deletePending}>
          {deletePending ? "Deleting..." : "Delete"}
        </button>
        <FormStatus error={deleteState.error} message={deleteState.message} />
      </form>
    </div>
  );
}
