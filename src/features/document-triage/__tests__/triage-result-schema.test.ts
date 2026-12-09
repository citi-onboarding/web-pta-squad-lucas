import { describe, expect, it } from "vitest";

import { triageResultSchema } from "../types/triage";
import { contractResult } from "./contract-fixtures";
import { customer, triageResult } from "./fixtures";
import { customerCheck, item, orderProposal } from "./order-fixtures";

function customers(count: number) {
  return Array.from({ length: count }, (_, index) => customer(index + 1));
}

function accepts(value: unknown) {
  return triageResultSchema.safeParse(value).success;
}

describe("triageResultSchema", () => {
  it("parses a published triage result unchanged", () => {
    expect(triageResultSchema.parse(triageResult)).toEqual({
      ...triageResult,
      orderProposal: null,
    });
  });

  it.each([
    ["order", triageResult],
    ["contract", contractResult()],
    ["other", { ...triageResult, classification: "other" }],
  ])("accepts the classification %s", (_, result) => {
    expect(accepts(result)).toBe(true);
  });

  it.each([
    { outcome: "needs_choice", match: null, options: customers(3) },
    { outcome: "not_found", match: null, options: [] },
  ])("accepts the outcome $outcome without a match", (outcome) => {
    expect(accepts({ ...triageResult, customer: outcome })).toBe(true);
  });

  it("rejects a confirmed outcome without a match", () => {
    expect(
      accepts({
        ...triageResult,
        customer: { outcome: "confirmed", match: null, options: [] },
      }),
    ).toBe(false);
  });

  it("accepts 10 customer options", () => {
    expect(
      accepts({
        ...triageResult,
        customer: {
          outcome: "needs_choice",
          match: null,
          options: customers(10),
        },
      }),
    ).toBe(true);
  });

  it("rejects more than 10 customer options", () => {
    expect(
      accepts({
        ...triageResult,
        customer: {
          outcome: "needs_choice",
          match: null,
          options: customers(11),
        },
      }),
    ).toBe(false);
  });

  it.each([
    ["classification", { ...triageResult, classification: "invoice" }],
    [
      "customer outcome",
      {
        ...triageResult,
        customer: { ...triageResult.customer, outcome: "guessed" },
      },
    ],
    [
      "step kind",
      { ...triageResult, steps: [{ kind: "write", description: "Saved." }] },
    ],
  ])("rejects a %s outside the published list", (_, value) => {
    expect(accepts(value)).toBe(false);
  });

  it.each(["classification", "reason", "customer", "notes", "steps"])(
    "rejects a result without %s",
    (field) => {
      const incomplete = Object.fromEntries(
        Object.entries(triageResult).filter(([key]) => key !== field),
      );

      expect(accepts(incomplete)).toBe(false);
    },
  );

  it.each(["id", "erpId", "name", "cnpj"])(
    "rejects a customer without %s",
    (field) => {
      const match = Object.fromEntries(
        Object.entries(customer(1)).filter(([key]) => key !== field),
      );

      expect(
        accepts({
          ...triageResult,
          customer: { outcome: "confirmed", match, options: [] },
        }),
      ).toBe(false);
    },
  );

  it.each([
    ["reason", { ...triageResult, reason: "" }],
    [
      "step description",
      { ...triageResult, steps: [{ kind: "read", description: "" }] },
    ],
  ])("rejects an empty %s", (_, value) => {
    expect(accepts(value)).toBe(false);
  });

  it("ignores an unknown extra field instead of rejecting the result", () => {
    expect(
      triageResultSchema.parse({ ...triageResult, extra: "ignored" }),
    ).toEqual({ ...triageResult, orderProposal: null });
  });
});

describe("triageResultSchema orderProposal", () => {
  const withProposal = (value: unknown) => ({
    ...triageResult,
    orderProposal: value,
  });

  it("parses a published order proposal unchanged", () => {
    const result = withProposal(orderProposal);

    expect(triageResultSchema.parse(result)).toEqual(result);
  });

  it("accepts a null order proposal", () => {
    expect(
      triageResultSchema.parse(withProposal(null)).orderProposal,
    ).toBeNull();
  });

  it("rejects an item with a negative quantity", () => {
    const invalid = {
      ...orderProposal,
      items: [item("P00014", -1, [0])],
    };

    expect(accepts(withProposal(invalid))).toBe(false);
  });

  it("rejects a line status outside the published list", () => {
    const invalid = {
      ...orderProposal,
      lines: orderProposal.lines.map((line) => ({
        ...line,
        status: "guessed",
      })),
    };

    expect(accepts(withProposal(invalid))).toBe(false);
  });

  it("rejects an alert code outside the published list", () => {
    const invalid = {
      ...orderProposal,
      alerts: [{ code: "invented", customerId: null, lineIndex: 0 }],
    };

    expect(accepts(withProposal(invalid))).toBe(false);
  });

  it("accepts the alerts that name a customer or a line", () => {
    const valid = {
      ...orderProposal,
      customerChecks: [
        customerCheck("00000000-0000-4000-8000-000000000001", {
          overdueCount: 1,
        }),
      ],
      alerts: [
        {
          code: "overdue_receivables",
          customerId: "00000000-0000-4000-8000-000000000001",
          lineIndex: null,
        },
        { code: "price_differs", customerId: null, lineIndex: 0 },
      ],
    };

    expect(accepts(withProposal(valid))).toBe(true);
  });

  it.each(["too_many_items", "catalog_incomplete"])(
    "accepts the proposal alert %s, with no customer and no line",
    (code) => {
      const valid = {
        ...orderProposal,
        alerts: [{ code, customerId: null, lineIndex: null }],
      };

      expect(accepts(withProposal(valid))).toBe(true);
    },
  );

  it("reads a missing order proposal as null", () => {
    expect(triageResultSchema.parse(triageResult).orderProposal).toBeNull();
  });

  it("rejects a confirmed customer missing from the customer checks", () => {
    const invalid = { ...orderProposal, customerChecks: [] };

    expect(accepts(withProposal(invalid))).toBe(false);
  });

  it("rejects a customer option missing from the customer checks", () => {
    const result = {
      ...triageResult,
      customer: {
        outcome: "needs_choice",
        match: null,
        options: customers(2),
      },
      orderProposal: {
        ...orderProposal,
        customerChecks: [customerCheck("00000000-0000-4000-8000-000000000001")],
      },
    };

    expect(accepts(result)).toBe(false);
    expect(
      accepts({
        ...result,
        orderProposal: {
          ...orderProposal,
          customerChecks: [
            customerCheck("00000000-0000-4000-8000-000000000001"),
            customerCheck("00000000-0000-4000-8000-000000000002"),
          ],
        },
      }),
    ).toBe(true);
  });
});
