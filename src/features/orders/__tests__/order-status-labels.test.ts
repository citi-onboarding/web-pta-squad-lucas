import { describe, expect, it } from "vitest";

import { orderStatusLabels } from "../lib/order-status-labels";

describe("order status labels", () => {
  it("names the eight statuses, in the order the filter offers them", () => {
    expect(Object.entries(orderStatusLabels)).toEqual([
      ["DRAFT", "Rascunho"],
      ["SENDING", "Enviando"],
      ["SENT_TO_ERP", "Enviado ao ERP"],
      ["SEND_ERROR", "Erro de envio"],
      ["CREDIT_BLOCKED", "Crédito bloqueado"],
      ["AWAITING_FINANCE", "Aguardando financeiro"],
      ["APPROVED", "Aprovado"],
      ["REJECTED", "Recusado"],
    ]);
  });
});
