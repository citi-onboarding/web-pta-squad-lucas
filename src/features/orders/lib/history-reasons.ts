// A Map, so that no inherited property name counts as a known code.
const reasonTexts = new Map([
  ["send-started", "Envio iniciado"],
  ["erp-accepted", "Aceito pelo ERP"],
  ["order-credit-blocked", "Bloqueado pelo crédito"],
  ["order-price-changed", "Preços alterados no ERP"],
  ["order-items-invalid", "Itens recusados"],
  ["order-erp-refused", "Recusado pelo ERP"],
  ["order-send-unavailable", "ERP indisponível"],
  ["order-send-uncertain", "Envio não confirmado pelo ERP"],
  ["finance-forwarded", "Encaminhado ao financeiro"],
  ["finance-approved", "Aprovado pelo financeiro"],
  ["finance-rejected", "Recusado pelo financeiro"],
]);

// Null for no reason or a code this screen does not know: codes are not shown.
export function historyReasonText(reason: string | null) {
  return reason === null ? null : (reasonTexts.get(reason) ?? null);
}
