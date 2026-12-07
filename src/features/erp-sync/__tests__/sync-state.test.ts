import { expect, it } from "vitest";

import type { SyncStatusView } from "../lib/sync-status-message";
import type { SyncRun } from "../types/sync-run";
import type { SyncStatus } from "../types/sync-status";

const modules = import.meta.glob<{
  getSyncState: (
    view: SyncStatusView,
    latestResult?: SyncRun["result"],
  ) => string;
}>("../lib/sync-state.ts");

const synced: SyncStatus = {
  lastSuccessfulSyncAt: Date.parse("2026-11-27T17:05:00Z"),
  running: false,
  erpAvailable: true,
};

it.each<{
  scenario: string;
  view: SyncStatusView;
  latestResult?: SyncRun["result"];
  expected: string;
}>([
  {
    scenario: "a current run takes priority over a failure",
    view: {
      kind: "ready",
      status: { ...synced, running: true, erpAvailable: false },
    },
    latestResult: "FAILED",
    expected: "running",
  },
  {
    scenario: "the backend reports an unavailable ERP",
    view: { kind: "ready", status: { ...synced, erpAvailable: false } },
    expected: "failed",
  },
  {
    scenario: "the newest run failed",
    view: { kind: "ready", status: { ...synced, erpAvailable: null } },
    latestResult: "FAILED",
    expected: "failed",
  },
  {
    scenario: "the newest run reached the request limit",
    view: { kind: "ready", status: { ...synced, erpAvailable: null } },
    latestResult: "RATE_LIMITED",
    expected: "failed",
  },
  {
    scenario: "there is no successful sync",
    view: { kind: "ready", status: { ...synced, lastSuccessfulSyncAt: null } },
    expected: "unknown",
  },
  {
    scenario: "status is still loading",
    view: { kind: "pending" },
    expected: "unknown",
  },
  {
    scenario: "status cannot be read",
    view: { kind: "unavailable" },
    expected: "unknown",
  },
  {
    scenario: "status is unavailable and the newest run failed",
    view: { kind: "unavailable" },
    latestResult: "FAILED",
    expected: "failed",
  },
  {
    scenario:
      "status is unavailable and the newest run reached the request limit",
    view: { kind: "unavailable" },
    latestResult: "RATE_LIMITED",
    expected: "failed",
  },
  {
    scenario: "availability is unknown after a successful sync",
    view: { kind: "ready", status: { ...synced, erpAvailable: null } },
    expected: "synced",
  },
  {
    scenario: "a partial run does not imply ERP failure",
    view: { kind: "ready", status: synced },
    latestResult: "PARTIAL",
    expected: "synced",
  },
])(
  "derives $expected when $scenario",
  async ({ view, latestResult, expected }) => {
    const load = modules["../lib/sync-state.ts"];
    expect(load, "the shared sync state is available").toBeDefined();
    if (!load) return;
    const { getSyncState } = await load();
    expect(getSyncState(view, latestResult)).toBe(expected);
  },
);
