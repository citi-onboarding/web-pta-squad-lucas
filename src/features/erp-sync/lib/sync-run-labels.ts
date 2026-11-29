import type { SyncRun } from "../types/sync-run";

const MAX_ERROR_DETAIL_LENGTH = 200;

export function getKindLabel(kind: SyncRun["kind"]) {
  return kind === "AUTOMATIC" ? "Automática" : "Pedida por alguém";
}

// The rate-limit label must not promise or imply any waiting time.
const RESULT_LABELS = {
  SUCCESS: "OK",
  PARTIAL: "Parcial",
  FAILED: "Falhou · vai tentar de novo",
  RATE_LIMITED: "Limite de consultas ao ERP atingido",
} as const;

export function getResultLabel(result: SyncRun["result"]) {
  return result === null ? "Em andamento" : RESULT_LABELS[result];
}

export function getCountsLabel(recordsRead: number, recordsChanged: number) {
  return `${recordsRead} lidos · ${recordsChanged} alterados`;
}

export function truncateErrorDetail(detail: string) {
  // Count characters, not UTF-16 units, so an emoji is never cut in half.
  const characters = Array.from(detail);

  return characters.length > MAX_ERROR_DETAIL_LENGTH
    ? `${characters.slice(0, MAX_ERROR_DETAIL_LENGTH).join("")}…`
    : detail;
}
