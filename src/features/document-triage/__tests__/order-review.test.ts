import { describe, expect, it } from "vitest";

import {
  type ReviewState,
  buildOrderReview,
  chooseCandidate,
  confirmSum,
  emptyReviewState,
  unconfirmSum,
} from "../lib/order-review";
import type { OrderProposal, TriageResult } from "../types/triage";
import { customer } from "./fixtures";
import {
  asWritten,
  candidate,
  customerCheck,
  item,
  line,
  orderProposal,
  proposal,
} from "./order-fixtures";

// Pure review model (design D2). Line numbers shown to the user are the
// backend zero-based `lineIndex` plus one (design D5).

const confirmedCustomer: TriageResult["customer"] = {
  outcome: "confirmed",
  match: customer(1),
  options: [],
};

const customerToChoose: TriageResult["customer"] = {
  outcome: "needs_choice",
  match: null,
  options: [customer(1), customer(2)],
};

function review(
  overrides: {
    proposal?: OrderProposal;
    customer?: Parameters<typeof buildOrderReview>[0]["customer"];
    chosenCustomerId?: string | null;
    state?: ReviewState;
  } = {},
) {
  return buildOrderReview({
    proposal: overrides.proposal ?? orderProposal,
    customer: overrides.customer ?? confirmedCustomer,
    chosenCustomerId: overrides.chosenCustomerId ?? null,
    state: overrides.state ?? emptyReviewState,
  });
}

// Intl.NumberFormat writes a no-break space after "R$"; the spec texts use a plain space.
function plain(texts: string[]) {
  return texts.map((text) => text.replaceAll(" ", " "));
}

// Line 2 (index 1) linked to P00050 with 20, line 6 (index 5) to choose with 5.
const sumByChoice = proposal({
  lines: [
    line({ quantity: 20, candidates: [candidate("P00050")] }),
    line({
      status: "needs_choice",
      quantity: 5,
      candidates: [candidate("P00050"), candidate("P00052")],
    }),
  ],
  items: [item("P00050", 20, [0])],
  proposedTotalCents: 20 * 1890,
});

describe("buildOrderReview items", () => {
  it("builds the items from the linked lines", () => {
    const { items, requestItems } = review({
      proposal: proposal({
        lines: [
          line({ quantity: 50, candidates: [candidate("P00014")] }),
          line({ quantity: 7, candidates: [candidate("P00015")] }),
        ],
        items: [item("P00014", 50, [0]), item("P00015", 7, [1])],
      }),
    });

    expect(items).toMatchObject([
      {
        productId: "product-P00014",
        erpId: "P00014",
        quantity: 50,
        lineNumbers: [1],
        needsSumConfirmation: false,
        sumText: null,
      },
      { productId: "product-P00015", quantity: 7, lineNumbers: [2] },
    ]);
    expect(requestItems).toEqual([
      { productId: "product-P00014", quantity: 50 },
      { productId: "product-P00015", quantity: 7 },
    ]);
  });

  it("includes a chosen candidate with the same unit using the line quantity", () => {
    const state = chooseCandidate(
      emptyReviewState,
      sumByChoice,
      1,
      "product-P00052",
    );
    const { items } = review({ proposal: sumByChoice, state });

    expect(items).toMatchObject([
      { productId: "product-P00050", quantity: 20, lineNumbers: [1] },
      { productId: "product-P00052", quantity: 5, lineNumbers: [2] },
    ]);
  });

  it("keeps a chosen candidate with a different unit out of the draft", () => {
    const toChoose = proposal({
      lines: [
        line({
          asWritten: asWritten({
            description: "Cabo",
            quantity: "30",
            unit: "metros",
            excerpt: "30 metros cabo",
          }),
          status: "needs_choice",
          quantity: 30,
          candidates: [
            candidate("P00020", { unit: "RL", unitMatches: false }),
            candidate("P00021", { unit: "M" }),
          ],
        }),
      ],
    });
    const state = chooseCandidate(
      emptyReviewState,
      toChoose,
      0,
      "product-P00020",
    );
    const result = review({ proposal: toChoose, state });

    expect(result.items).toEqual([]);
    expect(result.requestItems).toEqual([]);
    expect(result.leftOut).toEqual([
      {
        lineNumber: 1,
        excerpt: "30 metros cabo",
        quantity: "30",
        unit: "metros",
        status: "unit_mismatch",
      },
    ]);
  });

  it("keeps a chosen candidate out of the draft when the quantity was not read", () => {
    const unread = proposal({
      lines: [
        line({
          asWritten: asWritten({
            quantity: "dez",
            excerpt: "dez cabos",
          }),
          status: "needs_choice",
          quantity: null,
          candidates: [candidate("P00050"), candidate("P00051")],
        }),
      ],
    });
    const state = chooseCandidate(
      emptyReviewState,
      unread,
      0,
      "product-P00050",
    );
    const result = review({ proposal: unread, state });

    expect(result.items).toEqual([]);
    expect(result.requestItems).toEqual([]);
    expect(result.leftOut).toEqual([
      {
        lineNumber: 1,
        excerpt: "dez cabos",
        quantity: "dez",
        unit: "UN",
        status: "invalid_quantity",
      },
    ]);
  });

  it("reports a different unit before an unread quantity for a chosen candidate", () => {
    const unread = proposal({
      lines: [
        line({
          asWritten: asWritten({ quantity: "dez", unit: "metros" }),
          status: "needs_choice",
          quantity: null,
          candidates: [
            candidate("P00020", { unit: "RL", unitMatches: false }),
            candidate("P00021", { unit: "M" }),
          ],
        }),
      ],
    });
    const state = chooseCandidate(
      emptyReviewState,
      unread,
      0,
      "product-P00020",
    );
    const result = review({ proposal: unread, state });

    expect(result.items).toEqual([]);
    expect(result.leftOut.map(({ status }) => status)).toEqual([
      "unit_mismatch",
    ]);
  });

  it("does not accept the choice of an inactive candidate", () => {
    const toChoose = proposal({
      lines: [
        line({
          status: "needs_choice",
          candidates: [
            candidate("P00060", { active: false }),
            candidate("P00061"),
          ],
        }),
      ],
    });

    expect(
      chooseCandidate(emptyReviewState, toChoose, 0, "product-P00060"),
    ).toEqual(emptyReviewState);
  });

  it("does not accept a product that is not a candidate of the line", () => {
    expect(
      chooseCandidate(emptyReviewState, sumByChoice, 1, "product-P99999"),
    ).toEqual(emptyReviewState);
  });
});

describe("buildOrderReview lines left out", () => {
  it("lists every line outside the draft with its excerpt, written quantity, and status", () => {
    const { leftOut } = review();

    expect(leftOut).toEqual([
      {
        lineNumber: 2,
        excerpt: "10 UN Product as written",
        quantity: "30",
        unit: "metros",
        status: "unit_mismatch",
      },
      {
        lineNumber: 4,
        excerpt: "10 UN Product as written",
        quantity: "10",
        unit: "UN",
        status: "needs_choice",
      },
    ]);
  });

  it("lists not found, inactive, and unread quantity lines, in line order", () => {
    const { leftOut } = review({
      proposal: proposal({
        lines: [
          line({ status: "not_found", quantity: null, candidates: [] }),
          line({ status: "invalid_quantity", quantity: null }),
          line({
            status: "inactive_product",
            quantity: null,
            candidates: [candidate("P00070", { active: false })],
          }),
        ],
      }),
    });

    expect(
      leftOut.map(({ lineNumber, status }) => [lineNumber, status]),
    ).toEqual([
      [1, "not_found"],
      [2, "invalid_quantity"],
      [3, "inactive_product"],
    ]);
  });

  it("leaves nothing out when every line entered the draft", () => {
    const { leftOut } = review({
      proposal: proposal({
        lines: [line({ quantity: 5, candidates: [candidate("P00014")] })],
        items: [item("P00014", 5, [0])],
      }),
    });

    expect(leftOut).toEqual([]);
  });

  it("removes a chosen line from the lines left out", () => {
    const state = chooseCandidate(
      emptyReviewState,
      sumByChoice,
      1,
      "product-P00052",
    );

    expect(review({ proposal: sumByChoice, state }).leftOut).toEqual([]);
    expect(review({ proposal: sumByChoice }).leftOut).toHaveLength(1);
  });
});

describe("buildOrderReview repeated products", () => {
  it("shows a product linked on two lines once, with the sum text", () => {
    const { items } = review();
    const repeated = items.filter(({ erpId }) => erpId === "P00047");

    expect(repeated).toHaveLength(1);
    expect(repeated[0]).toMatchObject({
      quantity: 100,
      lineNumbers: [3, 5],
      needsSumConfirmation: true,
      sumConfirmed: false,
      sumText: "Linhas 3 e 5: 60 + 40 = 100",
    });
  });

  it("writes the sum text of a product written on three lines", () => {
    const { items } = review({
      proposal: proposal({
        lines: [
          line({ quantity: 10, candidates: [candidate("P00047")] }),
          line({ quantity: 5, candidates: [candidate("P00014")] }),
          line({ quantity: 20, candidates: [candidate("P00047")] }),
          line({ quantity: 5, candidates: [candidate("P00014")] }),
          line({ quantity: 30, candidates: [candidate("P00047")] }),
        ],
        items: [item("P00047", 60, [0, 2, 4]), item("P00014", 10, [1, 3])],
      }),
    });

    expect(items[0]).toMatchObject({
      lineNumbers: [1, 3, 5],
      sumText: "Linhas 1, 3 e 5: 10 + 20 + 30 = 60",
    });
  });

  it("groups a linked line with a chosen line and waits for the confirmation", () => {
    const state = chooseCandidate(
      emptyReviewState,
      sumByChoice,
      1,
      "product-P00050",
    );
    const { items } = review({ proposal: sumByChoice, state });

    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      productId: "product-P00050",
      quantity: 25,
      lineNumbers: [1, 2],
      needsSumConfirmation: true,
      sumConfirmed: false,
      sumText: "Linhas 1 e 2: 20 + 5 = 25",
    });
  });

  it("keeps the products in the order of their first line", () => {
    const { items } = review();

    expect(items.map(({ erpId }) => erpId)).toEqual(["P00014", "P00047"]);
  });

  it("holds an unconfirmed sum back from the request items until it is confirmed", () => {
    expect(review().requestItems).toEqual([
      { productId: "product-P00014", quantity: 50 },
    ]);

    const state = confirmSum(emptyReviewState, "product-P00047");

    expect(review({ state }).requestItems).toEqual([
      { productId: "product-P00014", quantity: 50 },
      { productId: "product-P00047", quantity: 100 },
    ]);
    expect(review({ state }).items[1]).toMatchObject({ sumConfirmed: true });
  });

  it("clears the confirmation of a sum when a choice changes it", () => {
    const grouped = chooseCandidate(
      emptyReviewState,
      sumByChoice,
      1,
      "product-P00050",
    );
    const confirmed = confirmSum(grouped, "product-P00050");

    expect(
      review({ proposal: sumByChoice, state: confirmed }).items[0],
    ).toMatchObject({
      sumConfirmed: true,
    });

    const changed = chooseCandidate(
      confirmed,
      sumByChoice,
      1,
      "product-P00052",
    );
    const { items } = review({ proposal: sumByChoice, state: changed });

    expect(changed.confirmedSums).not.toContain("product-P00050");
    expect(items[0]).toMatchObject({
      productId: "product-P00050",
      quantity: 20,
      lineNumbers: [1],
      needsSumConfirmation: false,
      sumText: null,
    });
  });

  it("returns an unchecked sum to unconfirmed and blocks opening again", () => {
    const grouped = chooseCandidate(
      emptyReviewState,
      sumByChoice,
      1,
      "product-P00050",
    );
    const confirmed = confirmSum(grouped, "product-P00050");
    const unchecked = unconfirmSum(confirmed, "product-P00050");
    const result = review({ proposal: sumByChoice, state: unchecked });

    expect(unchecked.confirmedSums).toEqual([]);
    expect(unchecked.choices).toEqual(confirmed.choices);
    expect(result.items[0]).toMatchObject({ sumConfirmed: false });
    expect(result.blocker).toBe("Confirme as somas dos produtos repetidos.");
  });

  it("asks for a new confirmation when the same sum is built again", () => {
    const grouped = chooseCandidate(
      emptyReviewState,
      sumByChoice,
      1,
      "product-P00050",
    );
    const confirmed = confirmSum(grouped, "product-P00050");
    const changed = chooseCandidate(
      confirmed,
      sumByChoice,
      1,
      "product-P00052",
    );
    const again = chooseCandidate(changed, sumByChoice, 1, "product-P00050");

    expect(
      review({ proposal: sumByChoice, state: again }).items[0],
    ).toMatchObject({
      quantity: 25,
      sumConfirmed: false,
    });
  });
});

describe("buildOrderReview alerts", () => {
  const alertsProposal = proposal({
    lines: [
      line({
        status: "inactive_product",
        quantity: null,
        candidates: [candidate("P00070", { active: false })],
      }),
      line({ candidates: [candidate("P00014")] }),
      line({
        quantity: 3,
        printedUnitPriceCents: 10900,
        priceDiffers: true,
        candidates: [candidate("P00016", { listPriceCents: 11610 })],
      }),
    ],
    items: [item("P00014", 10, [1]), item("P00016", 3, [2])],
    proposedTotalCents: 150_000,
    customerChecks: [
      customerCheck("00000000-0000-4000-8000-000000000001", {
        availableCreditCents: 50_000,
        overdueCount: 2,
        overdueTotalCents: 123_450,
      }),
      customerCheck("00000000-0000-4000-8000-000000000002"),
    ],
    alerts: [
      {
        code: "over_credit_limit",
        customerId: "00000000-0000-4000-8000-000000000001",
        lineIndex: null,
      },
      {
        code: "overdue_receivables",
        customerId: "00000000-0000-4000-8000-000000000001",
        lineIndex: null,
      },
      { code: "inactive_product", customerId: null, lineIndex: 0 },
      { code: "price_differs", customerId: null, lineIndex: 2 },
    ],
  });

  it("shows the alerts of the confirmed customer and the line alerts in the received order", () => {
    const { alerts, alertsNotice } = review({ proposal: alertsProposal });

    expect(plain(alerts)).toEqual([
      "Acima do crédito disponível: itens ligados somam R$ 537,30 e o disponível é R$ 500,00.",
      "Títulos vencidos: 2, somando R$ 1.234,50.",
      "Linha 1: produto inativo, não entra no pedido.",
      "Linha 3: preço impresso R$ 109,00, preço do ERP R$ 116,10. Vale o preço do ERP.",
    ]);
    expect(alertsNotice).toBeNull();
  });

  it("shows the customer not active alert", () => {
    const { alerts } = review({
      proposal: proposal({
        customerChecks: [
          customerCheck("00000000-0000-4000-8000-000000000001", {
            status: "BLOCKED",
          }),
        ],
        alerts: [
          {
            code: "customer_not_active",
            customerId: "00000000-0000-4000-8000-000000000001",
            lineIndex: null,
          },
        ],
      }),
    });

    expect(alerts).toEqual([
      "Cliente não ativo: o pedido não pode ser criado.",
    ]);
  });

  it("follows the customer the user chose", () => {
    const options = {
      proposal: alertsProposal,
      customer: customerToChoose,
    };
    const second = review({
      ...options,
      chosenCustomerId: "00000000-0000-4000-8000-000000000002",
    });
    const first = review({
      ...options,
      chosenCustomerId: "00000000-0000-4000-8000-000000000001",
    });

    expect(plain(second.alerts)).toEqual([
      "Linha 1: produto inativo, não entra no pedido.",
      "Linha 3: preço impresso R$ 109,00, preço do ERP R$ 116,10. Vale o preço do ERP.",
    ]);
    expect(plain(first.alerts)).toContain(
      "Títulos vencidos: 2, somando R$ 1.234,50.",
    );
  });

  it("asks for the customer choice and shows only line alerts while it is pending", () => {
    const { alerts, alertsNotice } = review({
      proposal: alertsProposal,
      customer: customerToChoose,
    });

    expect(plain(alerts)).toEqual([
      "Linha 1: produto inativo, não entra no pedido.",
      "Linha 3: preço impresso R$ 109,00, preço do ERP R$ 116,10. Vale o preço do ERP.",
    ]);
    expect(alertsNotice).toBe("Escolha o cliente para ver os alertas.");
  });

  it("never says there is no alert while the customer choice is pending", () => {
    const { alerts, alertsNotice } = review({
      proposal: proposal({
        customerChecks: [
          customerCheck("00000000-0000-4000-8000-000000000001"),
          customerCheck("00000000-0000-4000-8000-000000000002"),
        ],
      }),
      customer: customerToChoose,
    });

    expect(alerts).toEqual([]);
    expect(alertsNotice).toBe("Escolha o cliente para ver os alertas.");
  });

  it("says there is no alert when nothing is raised", () => {
    const { alerts, alertsNotice } = review({ proposal: proposal() });

    expect(alerts).toEqual([]);
    expect(alertsNotice).toBe("Nenhum alerta.");
  });
});

describe("buildOrderReview alerts follow the choices", () => {
  // Line 1 linked to P00014 (10 x 18,90); line 2 to choose, 10 units, printed R$ 109,00.
  const choiceProposal = proposal({
    lines: [
      line({ candidates: [candidate("P00014")] }),
      line({
        status: "needs_choice",
        printedUnitPriceCents: 10900,
        candidates: [
          candidate("P00016", { listPriceCents: 11610 }),
          candidate("P00017", { listPriceCents: 10900 }),
        ],
      }),
    ],
    items: [item("P00014", 10, [0])],
    proposedTotalCents: 18_900,
    customerChecks: [
      customerCheck("00000000-0000-4000-8000-000000000001", {
        availableCreditCents: 100_000,
      }),
    ],
    alerts: [],
  });

  function choose(productCode: string) {
    return chooseCandidate(
      emptyReviewState,
      choiceProposal,
      1,
      `product-${productCode}`,
    );
  }

  it("raises the credit alert when a chosen candidate takes the total above the credit", () => {
    const { alerts } = review({
      proposal: choiceProposal,
      state: choose("P00016"),
    });

    expect(plain(alerts)[0]).toBe(
      "Acima do crédito disponível: itens ligados somam R$ 1.350,00 e o disponível é R$ 1.000,00.",
    );
  });

  it("ignores a received credit alert when the draft total fits the credit", () => {
    const { alerts, alertsNotice } = review({
      proposal: {
        ...choiceProposal,
        alerts: [
          {
            code: "over_credit_limit",
            customerId: "00000000-0000-4000-8000-000000000001",
            lineIndex: null,
          },
        ],
      },
    });

    expect(alerts).toEqual([]);
    expect(alertsNotice).toBe("Nenhum alerta.");
  });

  it("puts the credit alert after the customer not active alert", () => {
    const { alerts } = review({
      proposal: {
        ...choiceProposal,
        customerChecks: [
          customerCheck("00000000-0000-4000-8000-000000000001", {
            status: "BLOCKED",
            availableCreditCents: 0,
          }),
        ],
        alerts: [
          {
            code: "customer_not_active",
            customerId: "00000000-0000-4000-8000-000000000001",
            lineIndex: null,
          },
        ],
      },
    });

    expect(plain(alerts)).toEqual([
      "Cliente não ativo: o pedido não pode ser criado.",
      "Acima do crédito disponível: itens ligados somam R$ 189,00 e o disponível é R$ 0,00.",
    ]);
  });

  it("shows the price difference of a chosen candidate with its ERP price", () => {
    const { alerts } = review({
      proposal: choiceProposal,
      state: choose("P00016"),
    });

    expect(plain(alerts)).toContain(
      "Linha 2: preço impresso R$ 109,00, preço do ERP R$ 116,10. Vale o preço do ERP.",
    );
  });

  it("shows no price difference when the chosen candidate has the printed price", () => {
    const { alerts } = review({
      proposal: choiceProposal,
      state: choose("P00017"),
    });

    expect(alerts.some((text) => text.startsWith("Linha 2"))).toBe(false);
  });

  it("shows the line alerts in line order", () => {
    const { alerts } = review({
      proposal: {
        ...choiceProposal,
        lines: [
          ...choiceProposal.lines,
          line({
            status: "inactive_product",
            quantity: null,
            candidates: [candidate("P00070", { active: false })],
          }),
        ],
        alerts: [{ code: "inactive_product", customerId: null, lineIndex: 2 }],
      },
      state: choose("P00016"),
    });

    expect(plain(alerts).slice(-2)).toEqual([
      "Linha 2: preço impresso R$ 109,00, preço do ERP R$ 116,10. Vale o preço do ERP.",
      "Linha 3: produto inativo, não entra no pedido.",
    ]);
  });
});

describe("buildOrderReview opening conditions", () => {
  const blockedCheck = proposal({
    customerChecks: [
      customerCheck("00000000-0000-4000-8000-000000000001", {
        status: "BLOCKED",
      }),
    ],
  });

  it("is open for an active confirmed customer without sums to confirm", () => {
    const result = review({ proposal: proposal() });

    expect(result.blocker).toBeNull();
    expect(result.canOpen).toBe(true);
  });

  it("is open for an active chosen customer", () => {
    const result = review({
      proposal: proposal({
        customerChecks: [
          customerCheck("00000000-0000-4000-8000-000000000001"),
          customerCheck("00000000-0000-4000-8000-000000000002"),
        ],
      }),
      customer: customerToChoose,
      chosenCustomerId: "00000000-0000-4000-8000-000000000002",
    });

    expect(result.canOpen).toBe(true);
  });

  it("asks for the customer choice", () => {
    const result = review({ proposal: proposal(), customer: customerToChoose });

    expect(result.canOpen).toBe(false);
    expect(result.blocker).toBe("Escolha o cliente.");
  });

  it("blocks when the customer was not found", () => {
    const result = review({
      proposal: proposal({ customerChecks: [] }),
      customer: { outcome: "not_found", match: null, options: [] },
    });

    expect(result.canOpen).toBe(false);
    expect(result.blocker).toBe(
      "Cliente não encontrado: inclua o pedido pela montagem.",
    );
  });

  it("blocks when the confirmed customer is not active", () => {
    const result = review({ proposal: blockedCheck });

    expect(result.canOpen).toBe(false);
    expect(result.blocker).toBe(
      "Cliente não ativo: o pedido não pode ser criado.",
    );
  });

  it("blocks when the chosen customer is not active", () => {
    const result = review({
      proposal: proposal({
        customerChecks: [
          customerCheck("00000000-0000-4000-8000-000000000001"),
          customerCheck("00000000-0000-4000-8000-000000000002", {
            status: "BLOCKED",
          }),
        ],
      }),
      customer: customerToChoose,
      chosenCustomerId: "00000000-0000-4000-8000-000000000002",
    });

    expect(result.blocker).toBe(
      "Cliente não ativo: o pedido não pode ser criado.",
    );
  });

  it("blocks while a sum is not confirmed and opens after it is", () => {
    const result = review();

    expect(result.canOpen).toBe(false);
    expect(result.blocker).toBe("Confirme as somas dos produtos repetidos.");

    const confirmed = review({
      state: confirmSum(emptyReviewState, "product-P00047"),
    });

    expect(confirmed.canOpen).toBe(true);
    expect(confirmed.blocker).toBeNull();
  });

  it("blocks a draft with more than 50 products", () => {
    const codes = Array.from(
      { length: 51 },
      (_, index) => `P${String(index).padStart(5, "0")}`,
    );
    const { canOpen, blocker } = review({
      proposal: proposal({
        lines: codes.map((code) => line({ candidates: [candidate(code)] })),
        items: codes.map((code, index) => item(code, 10, [index])),
      }),
    });

    expect(canOpen).toBe(false);
    expect(blocker).toBe(
      "O rascunho aceita até 50 produtos. Monte este pedido pela montagem.",
    );
  });

  it("opens a draft with exactly 50 products", () => {
    const codes = Array.from(
      { length: 50 },
      (_, index) => `P${String(index).padStart(5, "0")}`,
    );
    const { canOpen } = review({
      proposal: proposal({
        lines: codes.map((code) => line({ candidates: [candidate(code)] })),
        items: codes.map((code, index) => item(code, 10, [index])),
        customerChecks: [
          customerCheck("00000000-0000-4000-8000-000000000001", {
            availableCreditCents: 100_000_000,
          }),
        ],
      }),
    });

    expect(canOpen).toBe(true);
  });

  it("shows only the first missing condition", () => {
    const base = proposal({
      lines: [
        line({ quantity: 60, candidates: [candidate("P00047")] }),
        line({ quantity: 40, candidates: [candidate("P00047")] }),
      ],
      items: [item("P00047", 100, [0, 1])],
      customerChecks: [
        customerCheck("00000000-0000-4000-8000-000000000001"),
        customerCheck("00000000-0000-4000-8000-000000000002"),
      ],
    });

    expect(review({ proposal: base, customer: customerToChoose }).blocker).toBe(
      "Escolha o cliente.",
    );
    expect(
      review({
        proposal: base,
        customer: customerToChoose,
        chosenCustomerId: "00000000-0000-4000-8000-000000000001",
      }).blocker,
    ).toBe("Confirme as somas dos produtos repetidos.");

    const notFound = review({
      proposal: { ...base, customerChecks: [] },
      customer: { outcome: "not_found", match: null, options: [] },
    });

    expect(notFound.blocker).toBe(
      "Cliente não encontrado: inclua o pedido pela montagem.",
    );

    const inactive = review({
      proposal: {
        ...base,
        customerChecks: [
          customerCheck("00000000-0000-4000-8000-000000000001", {
            status: "BLOCKED",
          }),
        ],
      },
    });

    expect(inactive.blocker).toBe(
      "Cliente não ativo: o pedido não pode ser criado.",
    );
  });
});

describe("proposal alerts (backend review F-02, F-04)", () => {
  it("shows the proposal alerts first, before the customer alerts", () => {
    const result = review({
      proposal: proposal({
        ...orderProposal,
        customerChecks: [
          customerCheck("00000000-0000-4000-8000-000000000001", {
            overdueCount: 1,
            overdueTotalCents: 5000,
          }),
        ],
        alerts: [
          { code: "too_many_items", customerId: null, lineIndex: null },
          {
            code: "overdue_receivables",
            customerId: "00000000-0000-4000-8000-000000000001",
            lineIndex: null,
          },
        ],
      }),
    });

    expect(result.alerts[0]).toBe(
      "Mais de 50 produtos: o rascunho aceita até 50.",
    );
    expect(result.alerts[1]).toMatch(/^Títulos vencidos/);
  });

  it("shows catalog_incomplete while the customer is still to be chosen", () => {
    const result = review({
      customer: customerToChoose,
      proposal: proposal({
        ...orderProposal,
        customerChecks: [
          customerCheck("00000000-0000-4000-8000-000000000001"),
          customerCheck("00000000-0000-4000-8000-000000000002"),
        ],
        alerts: [
          { code: "catalog_incomplete", customerId: null, lineIndex: null },
        ],
      }),
    });

    expect(result.alerts).toContain(
      "Catálogo grande demais para ligar as linhas: confira cada item na montagem.",
    );
  });
});
