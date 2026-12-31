"use client";

import { useActionState } from "react";
import { FormStatus } from "@/components/auth/FormField";
import { syncWikiAction } from "@/lib/ebooks/wiki-actions";
import type { WikiSyncActionState } from "@/lib/ebooks/wiki-action-state";

const initialState: WikiSyncActionState = {};

export function WikiSyncForm({ repository }: { repository: string | null }) {
  const [state, action, pending] = useActionState(syncWikiAction, initialState);

  return (
    <div className="admin-panel admin-form-panel">
      <h2>Manual synchronization</h2>
      <p className="muted">
        Fetches the public Wiki Git repository, validates Markdown, stages a complete snapshot, then switches the active catalog.
        No visitor request fetches GitHub.
      </p>
      <p><strong>Repository:</strong> {repository ?? "Not configured"}</p>
      <FormStatus error={state.error} message={state.message} />
      {state.diagnostics ? (
        <section className="wiki-sync-diagnostics" aria-live="polite">
          <h3>Synchronization diagnostics</h3>
          <dl>
            <div><dt>Total pages discovered</dt><dd>{state.diagnostics.discoveredPages}</dd></div>
            <div><dt>Successfully imported</dt><dd>{state.diagnostics.importedPages}</dd></div>
            <div><dt>Skipped</dt><dd>{state.diagnostics.skippedPages.length}</dd></div>
            <div><dt>Failed</dt><dd>{state.diagnostics.failedPages.length}</dd></div>
            <div><dt>Duplicate slugs</dt><dd>{state.diagnostics.duplicateSlugs.length}</dd></div>
            <div>
              <dt>Invalid or unsupported page types</dt>
              <dd>{state.diagnostics.invalidPageTypes.length} (included in failed)</dd>
            </div>
          </dl>
          {state.diagnostics.skippedPages.length ? (
            <details>
              <summary>Skipped page reasons</summary>
              <ul>
                {state.diagnostics.skippedPages.map((item) => (
                  <li key={`${item.wikiPath}:${item.reason}`}><code>{item.wikiPath}</code>: {item.reason}</li>
                ))}
              </ul>
            </details>
          ) : null}
          {state.diagnostics.failedPages.length ? (
            <details open>
              <summary>Failed page reasons</summary>
              <ul>
                {state.diagnostics.failedPages.map((item) => (
                  <li key={`${item.wikiPath}:${item.reason}`}><code>{item.wikiPath}</code>: {item.reason}</li>
                ))}
              </ul>
            </details>
          ) : null}
          {state.diagnostics.duplicateSlugs.length ? (
            <details open>
              <summary>Duplicate slug conflicts</summary>
              <ul>
                {state.diagnostics.duplicateSlugs.map((item) => (
                  <li key={`${item.wikiPath}:${item.duplicateOf}`}>
                    <code>{item.slug}</code>: <code>{item.wikiPath}</code> conflicts with <code>{item.duplicateOf}</code>
                  </li>
                ))}
              </ul>
            </details>
          ) : null}
          {state.diagnostics.invalidPageTypes.length ? (
            <details open>
              <summary>Invalid or unsupported page types</summary>
              <ul>
                {state.diagnostics.invalidPageTypes.map((item) => (
                  <li key={`${item.wikiPath}:${item.reason}`}><code>{item.wikiPath}</code>: {item.reason}</li>
                ))}
              </ul>
            </details>
          ) : null}
        </section>
      ) : null}
      <form action={action}>
        <button className="btn" type="submit" disabled={pending || !repository}>
          {pending ? "Synchronizing..." : "Synchronize public Wiki"}
        </button>
      </form>
    </div>
  );
}
