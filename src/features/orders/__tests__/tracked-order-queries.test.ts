import { hashKey, QueryClient } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";

import { server } from "@/shared/testing/msw/server";
import { createTestApiClient } from "@/shared/testing/test-api-client";

import {
  loadedCustomers,
  trackedOrderQueryOptions,
  trackedOrdersQueryOptions,
} from "../queries/tracked-order-queries";
import {
  aguaViva,
  atacado,
  draftOrder,
  manyOrders,
  mercadoSol,
  sentDetail,
  sentOrder,
} from "./tracked-order-fixtures";
import { cursorAfter, trackedOrdersApi } from "./tracked-order-handlers";

// The client is built before the simulated server starts, so it must look
// fetch up on each call.
const client = createTestApiClient({
  fetch: (input, init) => globalThis.fetch(input, init),
});
const seller = {
  id: "3f0c8a52-6d1e-4b7a-9c43-2a5e8f1b7d90",
  role: "SELLER",
} as const;
const otherSeller = {
  id: "30000000-0000-4000-8000-000000000009",
  role: "SELLER",
} as const;

function createQueryClient() {
  return new QueryClient({ defaultOptions: { queries: { retry: false } } });
}

function useApi(data: Parameters<typeof trackedOrdersApi>[0]) {
  const api = trackedOrdersApi(data);
  server.use(...api.handlers);

  return api;
}

const names = (customers: { name: string }[]) =>
  new Set(customers.map((customer) => customer.name));

describe("order tracking query keys", () => {
  const listHash = (
    actor: Parameters<typeof trackedOrdersQueryOptions>[1],
    filters: Parameters<typeof trackedOrdersQueryOptions>[2],
  ) => hashKey(trackedOrdersQueryOptions(client, actor, filters).queryKey);
  const detailHash = (
    actor: Parameters<typeof trackedOrderQueryOptions>[1],
    orderId: string,
  ) => hashKey(trackedOrderQueryOptions(client, actor, orderId).queryKey);

  it("gives one key to the same user and filters", () => {
    expect(listHash(seller, { status: "DRAFT" })).toBe(
      listHash(seller, { status: "DRAFT" }),
    );
  });

  it("separates lists by user, role, customer and status", () => {
    const hashes = [
      listHash(seller, {}),
      listHash(otherSeller, {}),
      listHash({ id: seller.id, role: "MANAGER" }, {}),
      listHash(seller, { customerId: mercadoSol.id }),
      listHash(seller, { status: "DRAFT" }),
      listHash(seller, { customerId: mercadoSol.id, status: "DRAFT" }),
    ];

    expect(new Set(hashes).size).toBe(hashes.length);
  });

  it("separates details by user, role and order", () => {
    const hashes = [
      detailHash(seller, sentDetail.id),
      detailHash(otherSeller, sentDetail.id),
      detailHash({ id: seller.id, role: "MANAGER" }, sentDetail.id),
      detailHash(seller, draftOrder.id),
      listHash(seller, {}),
    ];

    expect(new Set(hashes).size).toBe(hashes.length);
  });
});

describe("order tracking queries", () => {
  it("follows each next cursor until the last page", async () => {
    const { requests } = useApi({ orders: manyOrders(45) });

    const data = await createQueryClient().fetchInfiniteQuery({
      ...trackedOrdersQueryOptions(client, seller, { status: "DRAFT" }),
      pages: 5,
    });

    expect(data.pages.map((page) => page.orders.length)).toEqual([20, 20, 5]);
    expect(requests.map((url) => url.searchParams.get("cursor"))).toEqual([
      null,
      cursorAfter(20),
      cursorAfter(40),
    ]);
    expect(requests.map((url) => url.searchParams.get("status"))).toEqual([
      "DRAFT",
      "DRAFT",
      "DRAFT",
    ]);
  });

  it("reads one order", async () => {
    useApi({ details: [sentDetail] });

    const order = await createQueryClient().fetchQuery(
      trackedOrderQueryOptions(client, seller, sentDetail.id),
    );

    expect(order.id).toBe(sentDetail.id);
  });
});

describe("customers of the loaded orders", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("gathers the customers of every list the user loaded", async () => {
    useApi({ orders: [draftOrder, sentOrder] });
    const queryClient = createQueryClient();

    await queryClient.fetchInfiniteQuery(
      trackedOrdersQueryOptions(client, seller, {}),
    );
    await queryClient.fetchInfiniteQuery(
      trackedOrdersQueryOptions(client, seller, {
        customerId: mercadoSol.id,
      }),
    );

    expect(names(loadedCustomers(queryClient, seller))).toEqual(
      new Set([mercadoSol.name, atacado.name]),
    );
  });

  it("includes the customers of every loaded page", async () => {
    useApi({
      orders: [
        ...manyOrders(20),
        { ...sentOrder, customer: aguaViva, status: "DRAFT" },
      ],
    });
    const queryClient = createQueryClient();

    await queryClient.fetchInfiniteQuery({
      ...trackedOrdersQueryOptions(client, seller, {}),
      pages: 2,
    });

    expect(names(loadedCustomers(queryClient, seller))).toEqual(
      new Set([mercadoSol.name, aguaViva.name]),
    );
  });

  it("ignores other users, other roles and order details", async () => {
    useApi({ orders: [draftOrder], details: [sentDetail] });
    const queryClient = createQueryClient();
    await queryClient.fetchInfiniteQuery(
      trackedOrdersQueryOptions(client, otherSeller, {}),
    );
    await queryClient.fetchInfiniteQuery(
      trackedOrdersQueryOptions(client, { id: seller.id, role: "MANAGER" }, {}),
    );
    await queryClient.fetchQuery(
      trackedOrderQueryOptions(client, seller, sentDetail.id),
    );

    expect(loadedCustomers(queryClient, seller)).toEqual([]);
  });

  it("keeps the customers of a list left unused for ten minutes", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    useApi({ orders: [sentOrder] });
    const queryClient = createQueryClient();
    await queryClient.fetchInfiniteQuery(
      trackedOrdersQueryOptions(client, seller, {}),
    );

    await vi.advanceTimersByTimeAsync(10 * 60_000);

    expect(names(loadedCustomers(queryClient, seller))).toEqual(
      new Set([atacado.name]),
    );
  });
});
