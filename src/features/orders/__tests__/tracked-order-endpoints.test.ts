import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { ApiContractError, ApiError } from "@/shared/lib/api/errors";
import { server } from "@/shared/testing/msw/server";
import { apiUrl, createTestApiClient } from "@/shared/testing/test-api-client";

import {
  getTrackedOrder,
  getTrackedOrders,
} from "../api/tracked-order-endpoints";
import {
  atacado,
  draftOrder,
  manyOrders,
  sentDetail,
} from "./tracked-order-fixtures";
import { cursorAfter, trackedOrdersApi } from "./tracked-order-handlers";

// The client is built before the simulated server starts, so it must look
// fetch up on each call.
const client = createTestApiClient({
  fetch: (input, init) => globalThis.fetch(input, init),
});

function useApi(data: Parameters<typeof trackedOrdersApi>[0] = {}) {
  const api = trackedOrdersApi(data);
  server.use(...api.handlers);

  return api;
}

describe("order tracking endpoints", () => {
  it("requests the list without parameters when nothing is filtered", async () => {
    const { requests } = useApi({ orders: [draftOrder] });

    const page = await getTrackedOrders(client, {});

    expect(requests).toHaveLength(1);
    expect(requests[0]?.pathname).toMatch(/\/api\/v1\/orders\/mine$/);
    expect(requests[0]?.search).toBe("");
    expect(page.orders.map((order) => order.id)).toEqual([draftOrder.id]);
    expect(page.nextCursor).toBeNull();
  });

  it("sends only the filters that are defined", async () => {
    const { requests } = useApi();

    await getTrackedOrders(client, {
      customerId: atacado.id,
      status: undefined,
      cursor: null,
    });

    expect([...(requests[0]?.searchParams ?? [])]).toEqual([
      ["customerId", atacado.id],
    ]);
  });

  it("sends both filters and the cursor exactly as received", async () => {
    const { requests } = useApi({ orders: manyOrders(45) });
    const first = await getTrackedOrders(client, {});

    const second = await getTrackedOrders(client, {
      customerId: draftOrder.customer.id,
      status: "DRAFT",
      cursor: first.nextCursor,
    });

    expect(requests[1]?.searchParams.get("customerId")).toBe(
      draftOrder.customer.id,
    );
    expect(requests[1]?.searchParams.get("status")).toBe("DRAFT");
    expect(requests[1]?.searchParams.get("cursor")).toBe(cursorAfter(20));
    expect(second.orders).toHaveLength(20);
  });

  it("requests the detail of one order", async () => {
    const { requests } = useApi({ details: [sentDetail] });

    const order = await getTrackedOrder(client, sentDetail.id);

    expect(requests[0]?.pathname).toMatch(
      new RegExp(`/api/v1/orders/mine/${sentDetail.id}$`),
    );
    expect(order.history).toHaveLength(3);
  });

  it("encodes the order ID as one path segment", async () => {
    const { requests } = useApi();

    await expect(getTrackedOrder(client, "a/b?c")).rejects.toThrow(ApiError);

    expect(requests[0]?.pathname).toMatch(/\/orders\/mine\/a%2Fb%3Fc$/);
    expect(requests[0]?.search).toBe("");
  });

  it("reports an unavailable order with its status", async () => {
    useApi();

    await expect(getTrackedOrder(client, sentDetail.id)).rejects.toMatchObject({
      name: "ApiError",
      status: 404,
    });
  });

  it.each([
    ["list", () => getTrackedOrders(client, {})],
    ["detail", () => getTrackedOrder(client, sentDetail.id)],
  ])("refuses a %s answer outside the contract", async (_name, request) => {
    const unexpected = () => HttpResponse.json({ unexpected: true });
    server.use(
      http.get(apiUrl("api/v1/orders/mine"), unexpected),
      http.get(apiUrl("api/v1/orders/mine/:id"), unexpected),
    );

    await expect(request()).rejects.toThrow(ApiContractError);
  });
});
