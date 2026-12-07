import type { SyncRun } from "../types/sync-run";
import type { SyncStatusView } from "./sync-status-message";

// What the integration is doing, from what the backend reports. The ERP is not
// probed on its own: "failed" comes from the last run, which proves nothing
// about this moment, and the words used on screen say so.
export type SyncState = "running" | "synced" | "failed" | "unknown";

export function getSyncState(
  view: SyncStatusView,
  latestResult?: SyncRun["result"],
): SyncState {
  const status = view.kind === "ready" ? view.status : undefined;
  if (status?.running) return "running";

  if (
    status?.erpAvailable === false ||
    latestResult === "FAILED" ||
    latestResult === "RATE_LIMITED"
  ) {
    return "failed";
  }

  return status === undefined || status.lastSuccessfulSyncAt === null
    ? "unknown"
    : "synced";
}
