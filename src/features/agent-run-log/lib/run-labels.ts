import type { AgentRun } from "../types/agent-run";

export type ResultTone = "neutral" | "warning" | "danger";

const RESULTS: Record<AgentRun["result"], { label: string; tone: ResultTone }> =
  {
    success: { label: "Concluída", tone: "neutral" },
    unreadable_pdf: { label: "PDF ilegível", tone: "warning" },
    timeout: { label: "Tempo esgotado", tone: "warning" },
    turns_exhausted: { label: "Limite de rodadas atingido", tone: "warning" },
    invalid_answer: { label: "Resposta inválida do modelo", tone: "danger" },
    provider_error: { label: "Falha do provedor do modelo", tone: "danger" },
    internal_error: { label: "Erro interno", tone: "danger" },
  };

// The words of the triage screen, so that both name a document the same way.
const DOCUMENT_TYPES = {
  order: "Pedido",
  contract: "Contrato",
  other: "Outro documento",
} as const;

export function getResultLabel(result: AgentRun["result"]) {
  return RESULTS[result].label;
}

export function getResultTone(result: AgentRun["result"]) {
  return RESULTS[result].tone;
}

export function getDocumentTypeLabel(documentType: AgentRun["documentType"]) {
  return documentType === null ? "—" : DOCUMENT_TYPES[documentType];
}
