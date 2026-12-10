// Shared by the unit, application, and Playwright tests. It imports nothing, so
// that Playwright can load it.
//
// The numbers are those of the real spreadsheets in the back end validation of
// change s3-10-history-load-report; the corrections of titulos.csv are those
// of the spec scenario "Corrections by type".

export const RUN_ID = "7d2f4c1e-9a3b-4e8d-b6c5-1f0a2e3d4c5b";

// 18:05 in America/Recife.
export const RECORDED_AT = "2026-12-09T21:05:00.000Z";

export const fileNames = [
  "Clientes - Comercial.xlsx",
  "Pedidos 2025-2026 - Comercial.xlsx",
  "titulos.csv",
] as const;

// A version 4 UUID that tells the issues apart by `seed`.
export function issueId(seed: number) {
  return `4b1c9e2a-7f3d-4c6b-9a8e-${seed.toString().padStart(12, "0")}`;
}

type Issue = { id: string; rowNumber: number; key: string | null };

export function makeIssue(overrides: Partial<Issue> = {}): Issue {
  return { id: issueId(415), rowNumber: 415, key: "894362", ...overrides };
}

// `count` issues from `firstRow`, one row apart; `key` gives each one its key.
export function makeIssues(
  count: number,
  firstRow: number,
  key: (index: number) => string | null,
  firstSeed = firstRow,
): Issue[] {
  return Array.from({ length: count }, (_, index) => ({
    id: issueId(firstSeed + index),
    rowNumber: firstRow + index,
    key: key(index),
  }));
}

export function makeGroup(overrides: Record<string, unknown> = {}) {
  return {
    problemType: "missing_customer_id",
    outcome: "PENDING",
    count: 1,
    issues: [makeIssue()],
    ...overrides,
  };
}

// The 36 titles without a customer: rows 415 and 572 are the real ones.
export const titlesWithoutCustomer = [
  makeIssue(),
  makeIssue({ id: issueId(572), rowNumber: 572, key: "894519" }),
  ...makeIssues(34, 600, (index) => String(895000 + index)),
];

export function makeTitlesFile(overrides: Record<string, unknown> = {}) {
  return {
    sourceFile: "titulos.csv",
    readCount: 8313,
    loadedCount: 8216,
    correctedCount: 364,
    discardedCount: 43,
    pendingCount: 54,
    correctionsByType: [
      { correctionType: "customer_resolved_by_name", count: 300 },
      { correctionType: "status_reconciled_from_payment_date", count: 64 },
    ],
    issueGroups: [
      makeGroup({ count: 36, issues: titlesWithoutCustomer }),
      makeGroup({
        problemType: "discarded_duplicate_after_cleaning",
        outcome: "DISCARDED",
        count: 37,
        issues: makeIssues(37, 2001, (index) => String(896000 + index)),
      }),
      makeGroup({
        problemType: "discarded_reversal_offset_row",
        outcome: "DISCARDED",
        count: 6,
        issues: makeIssues(6, 3001, (index) => String(897000 + index)),
      }),
      makeGroup({
        problemType: "conflicting_duplicate_title",
        outcome: "PENDING",
        count: 18,
        issues: makeIssues(18, 4001, (index) => String(898000 + index)),
      }),
    ],
    ...overrides,
  };
}

export function makeCustomersFile(overrides: Record<string, unknown> = {}) {
  return {
    sourceFile: "Clientes - Comercial.xlsx",
    readCount: 139,
    loadedCount: 120,
    correctedCount: 2,
    discardedCount: 16,
    pendingCount: 3,
    correctionsByType: [
      { correctionType: "erp_override_credit_limit", count: 2 },
    ],
    issueGroups: [
      makeGroup({
        problemType: "prospect_not_in_erp",
        count: 3,
        issues: [8, 55, 129].map((rowNumber, index) =>
          makeIssue({
            id: issueId(10_000 + rowNumber),
            rowNumber,
            key: `C0${index + 41}`,
          }),
        ),
      }),
      makeGroup({
        problemType: "discarded_duplicate_after_cleaning",
        outcome: "DISCARDED",
        count: 16,
        issues: makeIssues(16, 140, (index) => `C1${index + 10}`, 10_140),
      }),
      makeGroup({
        problemType: "erp_override_credit_limit",
        outcome: "ERP_PREVAILED",
        count: 2,
        issues: makeIssues(2, 21, (index) => `C00${index + 7}`, 10_021),
      }),
    ],
    ...overrides,
  };
}

// Noise rows carry no key.
export function makeOrdersFile(overrides: Record<string, unknown> = {}) {
  return {
    sourceFile: "Pedidos 2025-2026 - Comercial.xlsx",
    readCount: 15359,
    loadedCount: 15329,
    correctedCount: 777,
    discardedCount: 30,
    pendingCount: 0,
    correctionsByType: [
      { correctionType: "customer_resolved_by_name", count: 428 },
      { correctionType: "product_resolved_by_description", count: 361 },
    ],
    issueGroups: [
      makeGroup({
        problemType: "discarded_noise_row",
        outcome: "DISCARDED",
        count: 30,
        issues: makeIssues(30, 15360, () => null, 20_000),
      }),
    ],
    ...overrides,
  };
}

// A file the load does not know by name: it has no source name.
export function makeUnknownFile(overrides: Record<string, unknown> = {}) {
  return {
    sourceFile: "novos-clientes.csv",
    readCount: 10,
    loadedCount: 9,
    correctedCount: 0,
    discardedCount: 1,
    pendingCount: 0,
    correctionsByType: [],
    issueGroups: [],
    ...overrides,
  };
}

// A file that read no row at all.
export function makeEmptyFile(
  sourceFile = "titulos.csv",
  overrides: Record<string, unknown> = {},
) {
  return {
    sourceFile,
    readCount: 0,
    loadedCount: 0,
    correctedCount: 0,
    discardedCount: 0,
    pendingCount: 0,
    correctionsByType: [],
    issueGroups: [],
    ...overrides,
  };
}

export function makeReport(
  files: Record<string, unknown>[] = [
    makeCustomersFile(),
    makeOrdersFile(),
    makeTitlesFile(),
  ],
  run: { runId: string; recordedAt: string } | null = {
    runId: RUN_ID,
    recordedAt: RECORDED_AT,
  },
) {
  return { run, files };
}

export const emptyReport = { run: null, files: [] };

// The detail of row 415 of titulos.csv, in the spreadsheet column order.
export function makeIssueDetail(overrides: Record<string, unknown> = {}) {
  return {
    id: issueId(415),
    runId: RUN_ID,
    sourceFile: "titulos.csv",
    rowNumber: 415,
    problemType: "missing_customer_id",
    outcome: "PENDING",
    key: "894362",
    row: {
      id_titulo: "894362",
      id_cliente: null,
      num_pedido: "40718",
    },
    ...overrides,
  };
}

// Code and label, as in the spec table of the requirement "Corrections and
// problems by type".
export const labels = [
  ["customer_resolved_by_name", "Cliente identificado pelo nome"],
  ["product_resolved_by_description", "Produto identificado pela descrição"],
  [
    "status_reconciled_from_payment_date",
    "Status corrigido pela data de pagamento",
  ],
  ["reconciled_with_reversal_entry", "Título conciliado com o estorno"],
  ["erp_override_credit_limit", "Limite diferente do ERP (vale o ERP)"],
  ["erp_override_status", "Situação diferente do ERP (vale o ERP)"],
  ["erp_override_seller", "Vendedor diferente do ERP (vale o ERP)"],
  ["discarded_duplicate_after_cleaning", "Linha repetida"],
  ["discarded_noise_row", "Linha vazia ou de total"],
  ["discarded_reversal_offset_row", "Lançamento de estorno conciliado"],
  ["missing_customer_id", "Título sem cliente"],
  ["missing_customer_code", "Cliente sem código"],
  ["missing_order_number", "Sem número do pedido"],
  ["missing_title_number", "Sem número do título"],
  ["invalid_order_number", "Número do pedido inválido"],
  ["invalid_order_date", "Data do pedido inválida"],
  ["invalid_issue_date", "Data de emissão inválida"],
  ["invalid_due_date", "Data de vencimento inválida"],
  ["invalid_amount", "Valor inválido"],
  ["invalid_unit_price", "Preço unitário inválido"],
  ["invalid_quantity", "Quantidade inválida"],
  ["invalid_installment", "Parcela inválida"],
  ["invalid_order_status", "Status do pedido inválido"],
  ["invalid_receivable_status", "Status do título inválido"],
  ["conflicting_duplicate_title", "Título repetido com valores diferentes"],
  ["conflicting_duplicate_order_item", "Item repetido com valores diferentes"],
  ["prospect_not_in_erp", "Prospect que não existe no ERP"],
  ["customer_not_in_erp", "Cliente que não existe no ERP"],
  ["customer_cnpj_ambiguous", "CNPJ com mais de um cliente no ERP"],
  ["customer_no_match", "Cliente não encontrado no ERP"],
  ["customer_ambiguous_match", "Cliente com mais de um candidato no ERP"],
  ["no_match", "Não encontrado no ERP"],
  ["ambiguous_match", "Mais de um candidato no ERP"],
] as const;
