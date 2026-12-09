// Shared by the unit, application, and Playwright tests. It imports nothing, so
// that Playwright can load it.

// The run of the spec scenario "A successful run": 12:55 in America/Maceio.
export function makeRun(overrides: Record<string, unknown> = {}) {
  return {
    id: "run-1",
    startedAt: "2026-12-08T15:55:17.125Z",
    documentType: "contract",
    result: "success",
    toolsCalled: ["find_customer"],
    toolsRefused: ["drop_all"],
    durationMs: 34,
    inputTokens: 3700,
    outputTokens: 450,
    estimatedCostMicrocents: 1785000,
    ...overrides,
  };
}

// `count` runs, the first `completed` of them successful and the rest failed.
export function makeRuns(count: number, completed = count) {
  return Array.from({ length: count }, (_, index) =>
    makeRun({
      id: `run-${index + 1}`,
      result: index < completed ? "success" : "provider_error",
    }),
  );
}

export function makeHistory(
  runs: ReturnType<typeof makeRun>[] = [makeRun()],
  averageCostPerDocumentMicrocents: number | null = 1785000,
) {
  return { averageCostPerDocumentMicrocents, runs };
}

export const emptyHistory = makeHistory([], null);

// Result, label and tone, as in the spec table "Result labels and tone".
export const results = [
  ["success", "Concluída", "neutral"],
  ["unreadable_pdf", "PDF ilegível", "warning"],
  ["timeout", "Tempo esgotado", "warning"],
  ["turns_exhausted", "Limite de rodadas atingido", "warning"],
  ["invalid_answer", "Resposta inválida do modelo", "danger"],
  ["provider_error", "Falha do provedor do modelo", "danger"],
  ["internal_error", "Erro interno", "danger"],
] as const;

export const columns = [
  "Data e hora",
  "Resultado",
  "Documento",
  "Custo estimado",
  "Duração",
  "Tokens",
  "Ferramentas chamadas",
  "Ferramentas recusadas",
];

export const costNote =
  "Estimativa. Considera todas as execuções com custo calculado, não só as exibidas.";
