import type { AgentRun } from "../types/agent-run";

// The backend's default page size: with this many, there may be older runs.
const LISTED_LIMIT = 50;

export function getCountNote(count: number) {
  if (count >= LISTED_LIMIT) {
    return `Mostrando as ${count} execuções mais recentes.`;
  }

  return count === 1
    ? "1 execução registrada."
    : `${count} execuções registradas.`;
}

// Counted over the runs received only.
export function formatCompletedRuns(runs: AgentRun[]) {
  const completed = runs.filter((run) => run.result === "success").length;

  return `${completed} de ${runs.length}`;
}
