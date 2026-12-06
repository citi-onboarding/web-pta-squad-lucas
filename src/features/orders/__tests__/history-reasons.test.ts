import { describe, expect, it } from "vitest";

import { historyReasonText } from "../lib/history-reasons";

describe("history reason texts", () => {
  it.each([
    ["send-started", "Envio iniciado"],
    ["erp-accepted", "Aceito pelo ERP"],
    ["order-credit-blocked", "Bloqueado pelo crédito"],
    ["order-price-changed", "Preços alterados no ERP"],
    ["order-items-invalid", "Itens recusados"],
    ["order-erp-refused", "Recusado pelo ERP"],
    ["order-send-unavailable", "ERP indisponível"],
    ["order-send-uncertain", "Envio não confirmado pelo ERP"],
  ])("describes %s", (code, text) => {
    expect(historyReasonText(code)).toBe(text);
  });

  it.each([
    ["no reason", null],
    ["an unknown code", "added-later"],
    ["a name every object has", "toString"],
  ])("gives no text for %s", (_case, code) => {
    expect(historyReasonText(code)).toBeNull();
  });
});
