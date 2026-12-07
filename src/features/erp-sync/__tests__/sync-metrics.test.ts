import { expect, it } from "vitest";

import type { SyncRun } from "../types/sync-run";

const modules = import.meta.glob<{
  latestRun: (runs: SyncRun[]) => SyncRun | undefined;
  formatDuration: (run: SyncRun) => string | null;
  countProblems: (runs: SyncRun[]) => number;
  shortResult: (result: SyncRun["result"]) => string;
}>("../lib/sync-metrics.ts");

const start = Date.parse("2026-11-27T17:05:00Z");
const finished: SyncRun = {
  id: "newest",
  kind: "AUTOMATIC",
  startedAt: start,
  finishedAt: start + 75_000,
  result: "SUCCESS",
  recordsRead: 120,
  recordsChanged: 7,
  errorDetail: null,
};

it("uses start time for the newest run and counts failed, partial and rate-limited runs", async () => {
  const load = modules["../lib/sync-metrics.ts"];
  expect(load, "the shared sync metrics are available").toBeDefined();
  if (!load) return;
  const { latestRun, countProblems } = await load();
  const history: SyncRun[] = [
    {
      ...finished,
      id: "late-finish",
      startedAt: start - 60_000,
      finishedAt: start + 100_000,
      result: "PARTIAL",
    },
    finished,
    {
      ...finished,
      id: "failure",
      startedAt: start - 120_000,
      result: "FAILED",
    },
    {
      ...finished,
      id: "rate-limit",
      startedAt: start - 180_000,
      result: "RATE_LIMITED",
    },
    {
      ...finished,
      id: "running",
      startedAt: start - 240_000,
      finishedAt: null,
      result: null,
    },
  ];
  expect(latestRun(history)).toBe(finished);
  expect(latestRun([])).toBeUndefined();
  expect(countProblems(history)).toBe(3);
});

it.each([
  [45_000, "45 s"],
  [120_000, "2 min"],
  [75_000, "1 min 15 s"],
  [null, null],
] as const)(
  "formats a duration of %s milliseconds as %s",
  async (elapsed, expected) => {
    const load = modules["../lib/sync-metrics.ts"];
    expect(load, "the shared sync metrics are available").toBeDefined();
    if (!load) return;
    const { formatDuration } = await load();
    expect(
      formatDuration({
        ...finished,
        finishedAt: elapsed === null ? null : start + elapsed,
      }),
    ).toBe(expected);
  },
);

it.each([
  ["SUCCESS", "Concluída"],
  ["PARTIAL", "Parcial"],
  ["FAILED", "Falhou"],
  ["RATE_LIMITED", "Limite atingido"],
  [null, "Em andamento"],
] as const)("uses the short label for %s", async (result, label) => {
  const load = modules["../lib/sync-metrics.ts"];
  expect(load, "the shared sync metrics are available").toBeDefined();
  if (!load) return;
  const { shortResult } = await load();
  expect(shortResult(result)).toBe(label);
});
