"use server";

import { revalidatePath } from "next/cache";
import { getAdminContext } from "@/lib/auth/authorization";
import { fetchGitHubWiki, WikiSourceError } from "@/lib/ebooks/github-wiki";
import type { WikiSyncActionState } from "@/lib/ebooks/wiki-action-state";
import {
  analyzeWikiSourceFiles,
  prepareWikiSnapshot,
  type WikiSyncDiagnostics,
} from "@/lib/ebooks/wiki-sync-core";

function isSchemaNotReady(code: string | undefined) {
  return code === "42P01" || code === "PGRST202" || code === "PGRST205";
}

function logDatabaseFailure(stage: string, error: { code?: string }) {
  console.error(`[admin:wiki-sync] ${stage} failed`, { code: error.code });
}

function mergeSkippedPages(
  diagnostics: WikiSyncDiagnostics,
  additional: WikiSyncDiagnostics["skippedPages"],
) {
  const skippedByPath = new Map(
    diagnostics.skippedPages.map((item) => [item.wikiPath, item]),
  );
  for (const item of additional) skippedByPath.set(item.wikiPath, item);
  diagnostics.skippedPages = [...skippedByPath.values()];
}

export async function syncWikiAction(
  _state: WikiSyncActionState,
  _formData: FormData,
): Promise<WikiSyncActionState> {
  void _state;
  void _formData;
  const authorization = await getAdminContext();
  if (!authorization.authorized) return { error: "Admin access is required." };

  const { supabase, user } = authorization.context;
  let stagedSnapshotId: string | null = null;
  let activated = false;
  let diagnostics: WikiSyncDiagnostics | undefined;

  try {
    const source = await fetchGitHubWiki();
    const analysis = analyzeWikiSourceFiles(source.files);
    diagnostics = analysis.diagnostics;
    if (diagnostics.failedPages.length || diagnostics.duplicateSlugs.length) {
      return {
        error: "Wiki sync was not published. Resolve the reported invalid pages or duplicate slugs, then retry.",
        diagnostics,
      };
    }

    const parsedFiles = analysis.parsedFiles;
    const ebookIds = [...new Set(
      parsedFiles.flatMap(({ result }) =>
        "page" in result && result.page.ebook_id ? [result.page.ebook_id] : [],
      ),
    )];
    const ebookAccess = new Map<string, { id: string; accessLevel: "free" | "restricted"; published: boolean }>();

    if (ebookIds.length) {
      const { data, error } = await supabase
        .from("ebooks")
        .select("id,access_level,published")
        .in("id", ebookIds);
      if (error) {
        logDatabaseFailure("Ebook reference validation", error);
        if (isSchemaNotReady(error.code)) {
          return { error: "Apply the ebook Wiki migration before synchronizing.", diagnostics };
        }
        return { error: "Unable to validate Wiki ebook references.", diagnostics };
      }
      for (const ebook of data ?? []) {
        if (ebook.access_level === "free" || ebook.access_level === "restricted") {
          ebookAccess.set(ebook.id, {
            id: ebook.id,
            accessLevel: ebook.access_level,
            published: ebook.published,
          });
        }
      }
    }

    const prepared = prepareWikiSnapshot(parsedFiles, ebookAccess);
    mergeSkippedPages(diagnostics, prepared.skipped);
    if (!prepared.pages.length) {
      return {
        error: "No eligible Wiki pages remain after applying the public-content and ebook-access rules. The previous snapshot remains active.",
        diagnostics,
      };
    }

    const { data: snapshot, error: snapshotError } = await supabase
      .from("ebook_wiki_snapshots")
      .insert({
        commit_sha: source.commitSha,
        page_count: prepared.pages.length,
        created_by: user.id,
      })
      .select("id")
      .single();

    if (snapshotError || !snapshot) {
      if (snapshotError) logDatabaseFailure("Snapshot creation", snapshotError);
      if (isSchemaNotReady(snapshotError?.code)) {
        return { error: "Apply the ebook Wiki migration before synchronizing.", diagnostics };
      }
      return { error: "Unable to stage the Wiki snapshot. No content was published.", diagnostics };
    }
    stagedSnapshotId = snapshot.id;

    const rows = prepared.pages.map((page) => ({
      ...page,
      snapshot_id: stagedSnapshotId,
    }));
    for (let index = 0; index < rows.length; index += 5) {
      const { error } = await supabase
        .from("ebook_wiki_pages")
        .upsert(rows.slice(index, index + 5), { onConflict: "snapshot_id,wiki_path" });
      if (error) {
        logDatabaseFailure("Wiki page staging", error);
        if (isSchemaNotReady(error.code)) {
          return { error: "Apply the ebook Wiki migration before synchronizing.", diagnostics };
        }
        return { error: "Unable to stage all Wiki pages. The previous snapshot remains active.", diagnostics };
      }
    }

    const { error: publishError } = await supabase.rpc("publish_ebook_wiki_snapshot", {
      p_snapshot_id: stagedSnapshotId,
      p_expected_page_count: prepared.pages.length,
    });
    if (publishError) {
      logDatabaseFailure("Snapshot publication", publishError);
      if (isSchemaNotReady(publishError.code)) {
        return { error: "Apply the complete ebook Wiki migration before synchronizing.", diagnostics };
      }
      return { error: "Unable to publish the complete Wiki snapshot. The previous snapshot remains active.", diagnostics };
    }
    activated = true;
    stagedSnapshotId = null;
    diagnostics.importedPages = prepared.pages.length;

    revalidatePath("/ebooks");
    revalidatePath("/ebooks/wiki/[slug]", "page");
    revalidatePath("/admin/wiki-sync");

    return {
      message: `Synchronized ${prepared.pages.length} Wiki pages from commit ${source.commitSha.slice(0, 8)}. ${diagnostics.skippedPages.length} page(s) were skipped.`,
      diagnostics,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected synchronization failure.";
    console.error("[admin:wiki-sync] Synchronization failed", {
      name: error instanceof Error ? error.name : "UnknownError",
      stage: activated ? "after-publication" : "before-publication",
    });
    if (activated) {
      return {
        error: "The snapshot was published, but the admin page could not be refreshed. Reload the page.",
        diagnostics,
      };
    }
    if (error instanceof WikiSourceError) {
      return { error: `Wiki sync stopped: ${message}`, diagnostics };
    }
    return { error: "Wiki sync failed. The previous published snapshot remains active.", diagnostics };
  } finally {
    if (stagedSnapshotId && !activated) {
      const { error } = await supabase
        .from("ebook_wiki_snapshots")
        .delete()
        .eq("id", stagedSnapshotId);
      if (error) logDatabaseFailure("Staging cleanup", error);
    }
  }
}
