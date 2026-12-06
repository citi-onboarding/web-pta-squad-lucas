import { describe, expect, it } from "vitest";

import { triageResultSchema } from "../types/triage";
import { contractResult } from "./contract-fixtures";
import { customer, triageResult } from "./fixtures";

function customers(count: number) {
  return Array.from({ length: count }, (_, index) => customer(index + 1));
}

function accepts(value: unknown) {
  return triageResultSchema.safeParse(value).success;
}

describe("triageResultSchema", () => {
  it("parses a published triage result unchanged", () => {
    expect(triageResultSchema.parse(triageResult)).toEqual(triageResult);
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
    ).toEqual(triageResult);
  });
});
