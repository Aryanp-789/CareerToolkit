import type { WikiSyncDiagnostics } from "@/lib/ebooks/wiki-sync-core";

export type WikiSyncActionState = {
  error?: string;
  message?: string;
  diagnostics?: WikiSyncDiagnostics;
};
