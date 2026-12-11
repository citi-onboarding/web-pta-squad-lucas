import type { LoadOutcome } from "../types/load-report";

// The Portuguese label of each correction and problem code of the load. The
// two kinds share one map because their codes never collide.
const LABELS: Record<string, string> = {
  customer_resolved_by_name: "Cliente identificado pelo nome",
  product_resolved_by_description: "Produto identificado pela descrição",
  status_reconciled_from_payment_date:
    "Status corrigido pela data de pagamento",
  reconciled_with_reversal_entry: "Título conciliado com o estorno",
  erp_override_credit_limit: "Limite diferente do ERP (vale o ERP)",
  erp_override_status: "Situação diferente do ERP (vale o ERP)",
  erp_override_seller: "Vendedor diferente do ERP (vale o ERP)",
  discarded_duplicate_after_cleaning: "Linha repetida",
  discarded_noise_row: "Linha vazia ou de total",
  discarded_reversal_offset_row: "Lançamento de estorno conciliado",
  missing_customer_id: "Título sem cliente",
  missing_customer_code: "Cliente sem código",
  missing_order_number: "Sem número do pedido",
  missing_title_number: "Sem número do título",
  invalid_order_number: "Número do pedido inválido",
  invalid_order_date: "Data do pedido inválida",
  invalid_issue_date: "Data de emissão inválida",
  invalid_due_date: "Data de vencimento inválida",
  invalid_amount: "Valor inválido",
  invalid_unit_price: "Preço unitário inválido",
  invalid_quantity: "Quantidade inválida",
  invalid_installment: "Parcela inválida",
  invalid_order_status: "Status do pedido inválido",
  invalid_receivable_status: "Status do título inválido",
  conflicting_duplicate_title: "Título repetido com valores diferentes",
  conflicting_duplicate_order_item: "Item repetido com valores diferentes",
  prospect_not_in_erp: "Prospect que não existe no ERP",
  customer_not_in_erp: "Cliente que não existe no ERP",
  customer_cnpj_ambiguous: "CNPJ com mais de um cliente no ERP",
  customer_no_match: "Cliente não encontrado no ERP",
  customer_ambiguous_match: "Cliente com mais de um candidato no ERP",
  no_match: "Não encontrado no ERP",
  ambiguous_match: "Mais de um candidato no ERP",
};

// A code added later in the load is shown as itself until it gets a label.
export function labelFor(code: string): string {
  return Object.hasOwn(LABELS, code) ? LABELS[code] : code;
}

export type OutcomeTone = "warning" | "neutral" | "info";

const OUTCOMES: Record<LoadOutcome, { label: string; tone: OutcomeTone }> = {
  PENDING: { label: "Pendente", tone: "warning" },
  DISCARDED: { label: "Descartada", tone: "neutral" },
  ERP_PREVAILED: { label: "Vale o ERP", tone: "info" },
};

export function getOutcome(outcome: LoadOutcome) {
  return OUTCOMES[outcome];
}
