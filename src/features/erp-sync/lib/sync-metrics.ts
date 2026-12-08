import type { SyncRun } from "../types/sync-run";

// The newest run, whatever the order of the list.
export function latestRun(runs: SyncRun[]): SyncRun | undefined {
  return runs.reduce<SyncRun | undefined>(
    (latest, run) =>
      latest === undefined || run.startedAt > latest.startedAt ? run : latest,
    undefined,
  );
}

// How long a finished run took, in words; null while it is still running.
export function formatDuration(run: SyncRun): string | null {
  if (run.finishedAt === null) return null;

  const seconds = Math.max(
    0,
    Math.round((run.finishedAt - run.startedAt) / 1000),
  );

  if (seconds < 60) return `${seconds} s`;

  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;

  return rest === 0 ? `${minutes} min` : `${minutes} min ${rest} s`;
}

// Runs of the loaded history that did not finish well.
export function countProblems(runs: SyncRun[]) {
  return runs.filter(
    (run) =>
      run.result === "FAILED" ||
      run.result === "PARTIAL" ||
      run.result === "RATE_LIMITED",
  ).length;
}

// A short word for a metric; the table keeps the full labels.
export function shortResult(result: SyncRun["result"]) {
  switch (result) {
    case null:
      return "Em andamento";
    case "SUCCESS":
      return "Concluída";
    case "PARTIAL":
      return "Parcial";
    case "FAILED":
      return "Falhou";
    case "RATE_LIMITED":
      return "Limite atingido";
  }
}
