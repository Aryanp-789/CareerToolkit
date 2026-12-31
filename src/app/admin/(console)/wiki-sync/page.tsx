import { WikiSyncForm } from "@/components/admin/WikiSyncForm";
import { requireAdminPage } from "@/lib/auth/authorization";

export const metadata = { title: "GitHub Wiki sync | CareerToolkit" };
export const runtime = "nodejs";
export const maxDuration = 60;

export default async function AdminWikiSyncPage() {
  const { supabase } = await requireAdminPage();
  const repository = process.env.GITHUB_WIKI_REPOSITORY?.trim() || null;
  const { data: state, error: stateError } = await supabase
    .from("ebook_wiki_sync_state")
    .select("current_snapshot_id,updated_at")
    .eq("id", true)
    .maybeSingle();

  let snapshot: { commit_sha: string; page_count: number; created_at: string } | null = null;
  let migrationRequired =
    stateError?.code === "42P01" || stateError?.code === "PGRST202" || stateError?.code === "PGRST205";
  if (stateError && !migrationRequired) {
    console.error("[admin:wiki-sync] Could not load sync status", { code: stateError.code });
    throw new Error("Unable to load Wiki synchronization status.");
  }
  if (state?.current_snapshot_id) {
    const { data, error } = await supabase
      .from("ebook_wiki_snapshots")
      .select("commit_sha,page_count,created_at")
      .eq("id", state.current_snapshot_id)
      .maybeSingle();
    if (error) {
      migrationRequired = error.code === "42P01" || error.code === "PGRST202" || error.code === "PGRST205";
      if (!migrationRequired) {
        console.error("[admin:wiki-sync] Could not load current snapshot", { code: error.code });
        throw new Error("Unable to load Wiki synchronization status.");
      }
    } else {
      snapshot = data;
    }
  }

  return (
    <section className="admin-content">
      <div className="admin-page-heading">
        <div>
          <span className="eyebrow">Content management</span>
          <h1>GitHub Wiki synchronization</h1>
          <p className="muted">Import public Wiki Markdown as free learning material without modifying ebook orders or private files.</p>
        </div>
      </div>
      {migrationRequired ? (
        <div className="admin-panel" role="status">
          Apply <code>007_github_wiki_learning_content.sql</code> manually in Supabase SQL Editor before syncing.
        </div>
      ) : (
        <div className="admin-panel">
          <h2>Current snapshot</h2>
          {snapshot ? (
            <p>
              Commit <code>{snapshot.commit_sha.slice(0, 12)}</code>; {snapshot.page_count} pages; synchronized{" "}
              {new Date(snapshot.created_at).toLocaleString()}.
            </p>
          ) : (
            <p className="muted">No Wiki snapshot has been synchronized yet.</p>
          )}
        </div>
      )}
      <WikiSyncForm repository={repository} />
    </section>
  );
}
