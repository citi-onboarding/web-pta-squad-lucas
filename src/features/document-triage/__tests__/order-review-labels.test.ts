import { describe, expect, it } from "vitest";

import { alertParts, linkedLinesText } from "../lib/order-review-labels";

// Spec: "Order draft summary" (redesign-triage-order-proposal).
describe("linkedLinesText", () => {
  it.each([
    [2, 4, "2 de 4 linhas ligadas ao catálogo"],
    [0, 3, "0 de 3 linhas ligadas ao catálogo"],
    [4, 4, "4 de 4 linhas ligadas ao catálogo"],
    [1, 1, "1 de 1 linha ligada ao catálogo"],
    [0, 1, "0 de 1 linha ligada ao catálogo"],
  ])("writes %i of %i lines", (linked, total, text) => {
    expect(linkedLinesText(linked, total)).toBe(text);
  });
});

// The label of an alert is shown in bold; its text is unchanged.
describe("alertParts", () => {
  it("splits the label before the first colon", () => {
    expect(
      alertParts(
        "Linha 2: preço impresso R$ 109,00, preço do ERP R$ 112,00. Vale o preço do ERP.",
      ),
    ).toEqual({
      label: "Linha 2:",
      text: "preço impresso R$ 109,00, preço do ERP R$ 112,00. Vale o preço do ERP.",
    });
  });

  it("keeps an alert without a label whole", () => {
    expect(alertParts("Sem rótulo.")).toEqual({
      label: null,
      text: "Sem rótulo.",
    });
  });
});
