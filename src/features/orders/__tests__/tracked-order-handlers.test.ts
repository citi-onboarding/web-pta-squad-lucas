import { describe, expect, it } from "vitest";

import { server } from "@/shared/testing/msw/server";
import { apiUrl } from "@/shared/testing/test-api-client";

import {
  atacado,
  draftOrder,
  manyOrders,
  sentDetail,
  sentOrder,
} from "./tracked-order-fixtures";
import { cursorAfter, trackedOrdersApi } from "./tracked-order-handlers";

type Page = { orders: { id: string }[]; nextCursor: string | null };

async function readList(query: Record<string, string> = {}) {
  const url = new URL(apiUrl("api/v1/orders/mine"));
  url.search = new URLSearchParams(query).toString();
  const response = await fetch(url);

  return { status: response.status, body: (await response.json()) as Page };
}

// A guard on the test support: the screens will rely on these answers.
describe("simulated order tracking API", () => {
  it("pages 45 orders as 20, 20 and 5", async () => {
    server.use(...trackedOrdersApi({ orders: manyOrders(45) }).handlers);

    const first = await readList();
    const second = await readList({ cursor: cursorAfter(20) });
    const third = await readList({ cursor: cursorAfter(40) });

    expect(first.body.orders).toHaveLength(20);
    expect(first.body.nextCursor).toBe(cursorAfter(20));
    expect(second.body.orders).toHaveLength(20);
    expect(third.body.orders).toHaveLength(5);
    expect(third.body.nextCursor).toBeNull();
  });

  it("filters by customer and status and refuses an unknown cursor", async () => {
    server.use(
      ...trackedOrdersApi({ orders: [draftOrder, sentOrder] }).handlers,
    );

    const filtered = await readList({
      customerId: atacado.id,
      status: "SENT_TO_ERP",
    });
    const refused = await readList({ cursor: "rewritten" });

    expect(filtered.body.orders.map((order) => order.id)).toEqual([
      sentOrder.id,
    ]);
    expect(refused.status).toBe(400);
  });

  it("answers a known order and 404 for any other", async () => {
    server.use(...trackedOrdersApi({ details: [sentDetail] }).handlers);

    const found = await fetch(apiUrl(`api/v1/orders/mine/${sentDetail.id}`));
    const missing = await fetch(apiUrl("api/v1/orders/mine/unknown"));

    expect(found.status).toBe(200);
    expect(missing.status).toBe(404);
  });
});
