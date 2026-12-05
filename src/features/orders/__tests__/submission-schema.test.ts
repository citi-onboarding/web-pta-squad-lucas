import { describe, expect, it } from "vitest";

import { refusalSchema, submissionSchema } from "../types/submission";
import { sellerId, soap } from "./fixtures";
import { priceChange, refused, sent, snapshot } from "./send-fixtures";
import type { Reason, Snapshot } from "./send-fixtures";

const entry: Snapshot["history"][number] = {
  previousStatus: null,
  nextStatus: "DRAFT",
  actorId: sellerId,
  occurredAt: "2026-12-01T17:05:00Z",
  reason: null,
  priceDifference: null,
};

const priceDifference = {
  reviewedTotalCents: 1500,
  erpTotalCents: 1350,
  differenceCents: -150,
};

const withDifference = (value: unknown) => ({
  ...sent,
  history: [{ ...entry, priceDifference: value }],
});

describe("submission history contract", () => {
  it.each([
    ["null", null],
    ["a negative difference", priceDifference],
    [
      "a zero difference",
      { ...priceDifference, erpTotalCents: 1500, differenceCents: 0 },
    ],
  ])("keeps a price difference that is %s", (_case, value) => {
    const result = submissionSchema.safeParse(withDifference(value));

    expect(result.error?.issues ?? []).toEqual([]);
    expect(result.data?.history[0]).toHaveProperty("priceDifference", value);
  });

  it.each<[string, unknown]>([
    ["text instead of an object", "-150"],
    ["an empty object", {}],
    [
      "no reviewed total",
      { ...priceDifference, reviewedTotalCents: undefined },
    ],
    ["no ERP total", { ...priceDifference, erpTotalCents: undefined }],
    ["no difference", { ...priceDifference, differenceCents: undefined }],
    [
      "a fractional reviewed total",
      { ...priceDifference, reviewedTotalCents: 1500.5 },
    ],
    ["a textual ERP total", { ...priceDifference, erpTotalCents: "1350" }],
    ["a null difference", { ...priceDifference, differenceCents: null }],
  ])("rejects a price difference with %s", (_case, value) => {
    expect(submissionSchema.safeParse(withDifference(value)).success).toBe(
      false,
    );
  });

  it("accepts a first transition and a later one with a reason", () => {
    const result = submissionSchema.safeParse({
      ...sent,
      history: [
        entry,
        {
          ...entry,
          previousStatus: "SENDING",
          nextStatus: "SENT_TO_ERP",
          reason: "Accepted",
        },
      ],
    });

    expect(result.error?.issues ?? []).toEqual([]);
  });

  it.each<[string, object]>([
    ["an unknown previous status", { previousStatus: "SHIPPED" }],
    ["a missing next status", { nextStatus: null }],
    ["an actor that is not a UUID", { actorId: "seller" }],
    ["an ambiguous time", { occurredAt: "2026-12-01 17:05" }],
    ["a missing reason", { reason: undefined }],
  ])("rejects an entry with %s", (_case, broken) => {
    const result = submissionSchema.safeParse({
      ...snapshot(),
      history: [{ ...entry, ...broken }],
    });

    expect(result.success).toBe(false);
  });
});

describe("price change refusal contract", () => {
  it("requires the typed price change", () => {
    const code = "order-price-changed";

    expect(refusalSchema.safeParse({ code, priceChange }).success).toBe(true);
    expect(refusalSchema.safeParse({ code }).success).toBe(false);
    expect(
      submissionSchema.safeParse({ ...snapshot(), outcome: { code } }).success,
    ).toBe(false);
  });
});

describe("ERP refusal contract", () => {
  const code = "order-erp-refused";
  const quantity: Reason = { code: "quantity", productId: soap.id };

  it("keeps the reasons of a refusal", () => {
    const reasons = [
      { code: "customer", productId: null },
      quantity,
      { code: "other", productId: null },
    ];

    const result = refusalSchema.safeParse({ code, reasons });

    expect(result.error?.issues ?? []).toEqual([]);
    expect(result.data).toEqual({ code, reasons });
  });

  it("keeps the reasons of a refused draft snapshot", () => {
    const result = submissionSchema.safeParse(refused([quantity]));

    expect(result.error?.issues ?? []).toEqual([]);
    expect(result.data?.outcome).toEqual({ code, reasons: [quantity] });
  });

  it.each<[string, unknown]>([
    ["an empty list", []],
    ["an unknown code", [{ code: "price", productId: null }]],
    ["a product that is not a UUID", [{ code: "quantity", productId: "x" }]],
    ["a missing product", [{ code: "quantity" }]],
    ["a repeated reason", [quantity, { ...quantity }]],
  ])("rejects %s", (_case, reasons) => {
    expect(refusalSchema.safeParse({ code, reasons }).success).toBe(false);
  });
});
