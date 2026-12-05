import { describe, expect, it } from "vitest";

import {
  trackedOrderListSchema,
  trackedOrderSchema,
} from "../types/tracked-order";
import {
  draftDetail,
  draftOrder,
  sentDetail,
  sentOrder,
} from "./tracked-order-fixtures";

const listBody = { orders: [draftOrder, sentOrder], nextCursor: "next" };

describe("order tracking list contract", () => {
  it("accepts a page and reads its timestamps", () => {
    const result = trackedOrderListSchema.safeParse(listBody);

    expect(result.error?.issues ?? []).toEqual([]);
    expect(result.data?.nextCursor).toBe("next");
    expect(result.data?.orders.map((order) => order.createdAt)).toEqual([
      Date.parse(draftOrder.createdAt),
      Date.parse(sentOrder.createdAt),
    ]);
    expect(result.data?.orders[0]?.erpOrderNumber).toBeNull();
    expect(result.data?.orders[1]?.erpOrderNumber).toBe(4321);
  });

  it("accepts an empty last page", () => {
    const result = trackedOrderListSchema.safeParse({
      orders: [],
      nextCursor: null,
    });

    expect(result.error?.issues ?? []).toEqual([]);
  });

  it("ignores a property the contract does not list", () => {
    const result = trackedOrderListSchema.safeParse({
      ...listBody,
      orders: [{ ...draftOrder, addedLater: true }],
    });

    expect(result.error?.issues ?? []).toEqual([]);
  });

  it.each([
    ["an unknown status", { status: "CANCELLED" }],
    ["an order ID that is not a UUID", { id: "42" }],
    [
      "a customer ID that is not a UUID",
      { customer: { ...draftOrder.customer, id: "C0102" } },
    ],
    ["a creation time without a zone", { createdAt: "2026-12-05T13:30:00" }],
    ["a total with a fraction", { totalCents: 123.45 }],
    ["no ERP number field", { erpOrderNumber: undefined }],
  ])("rejects %s", (_case, change) => {
    const result = trackedOrderListSchema.safeParse({
      orders: [{ ...draftOrder, ...change }],
      nextCursor: null,
    });

    expect(result.success).toBe(false);
  });

  it.each([
    ["a missing next cursor", {}],
    ["an empty next cursor", { nextCursor: "" }],
  ])("rejects %s", (_case, cursor) => {
    const result = trackedOrderListSchema.safeParse({ orders: [], ...cursor });

    expect(result.success).toBe(false);
  });
});

describe("order tracking detail contract", () => {
  const [item] = sentDetail.items;
  const [entry] = sentDetail.history;

  it("accepts a sent order with its items and history", () => {
    const result = trackedOrderSchema.safeParse(sentDetail);

    expect(result.error?.issues ?? []).toEqual([]);
    expect(result.data?.reviewedTotalCents).toBe(10000);
    expect(result.data?.erpTotalCents).toBe(10500);
    expect(result.data?.items.map((line) => line.product.erpId)).toEqual([
      "P0042",
      "P0099",
    ]);
    expect(result.data?.history.map((step) => step.occurredAt)).toEqual(
      sentDetail.history.map((step) => Date.parse(step.occurredAt)),
    );
  });

  it("accepts a draft without ERP data, items or history", () => {
    const result = trackedOrderSchema.safeParse(draftDetail);

    expect(result.error?.issues ?? []).toEqual([]);
    expect(result.data?.erpTotalCents).toBeNull();
    expect(result.data?.erpOrderNumber).toBeNull();
    expect(result.data?.history).toEqual([]);
  });

  it("accepts an entry without a previous status or reason", () => {
    const result = trackedOrderSchema.safeParse({
      ...sentDetail,
      history: [{ ...entry, previousStatus: null, reason: null }],
    });

    expect(result.error?.issues ?? []).toEqual([]);
  });

  it("keeps a reason code it does not know", () => {
    const result = trackedOrderSchema.safeParse({
      ...sentDetail,
      history: [{ ...entry, reason: "added-later" }],
    });

    expect(result.data?.history[0]?.reason).toBe("added-later");
  });

  it.each([
    ["no saved total", { reviewedTotalCents: undefined }],
    ["no ERP total field", { erpTotalCents: undefined }],
    ["an item with quantity zero", { items: [{ ...item, quantity: 0 }] }],
    [
      "an entry with an unknown status",
      { history: [{ ...entry, nextStatus: "CANCELLED" }] },
    ],
    [
      "an entry time without a zone",
      { history: [{ ...entry, occurredAt: "2026-12-04T18:00:00" }] },
    ],
    [
      "an actor without a name",
      { history: [{ ...entry, actor: { id: entry?.actor.id } }] },
    ],
  ])("rejects %s", (_case, change) => {
    const result = trackedOrderSchema.safeParse({ ...sentDetail, ...change });

    expect(result.success).toBe(false);
  });
});
