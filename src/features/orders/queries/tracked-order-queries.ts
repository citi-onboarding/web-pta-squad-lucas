import { infiniteQueryOptions, queryOptions } from "@tanstack/react-query";
import type { InfiniteData, QueryClient } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import {
  getTrackedOrder,
  getTrackedOrders,
} from "../api/tracked-order-endpoints";
import { orderQueryRules } from "./order-queries";
import type { DraftActor } from "../types/order";
import type {
  TrackedOrderFilters,
  TrackedOrderList,
} from "../types/tracked-order";

type TrackingActor = Pick<DraftActor, "id" | "role">;

function trackingKey(actor: TrackingActor) {
  return ["orders", "mine", actor.id, actor.role] as const;
}

export function trackedOrdersQueryOptions(
  client: ApiClient,
  actor: TrackingActor,
  filters: TrackedOrderFilters,
) {
  return infiniteQueryOptions({
    ...orderQueryRules,
    queryKey: [
      ...trackingKey(actor),
      "list",
      filters.customerId ?? null,
      filters.sellerId ?? null,
      filters.status ?? null,
    ],
    queryFn: ({ pageParam }) =>
      getTrackedOrders(client, { ...filters, cursor: pageParam }),
    initialPageParam: null as string | null,
    getNextPageParam: (page) => page.nextCursor,
    // The customer filter offers the customers of every list loaded on this
    // page, so none may be collected while the page is open.
    gcTime: Infinity,
  });
}

export function trackedOrderQueryOptions(
  client: ApiClient,
  actor: TrackingActor,
  orderId: string,
) {
  return queryOptions({
    ...orderQueryRules,
    queryKey: [...trackingKey(actor), "detail", orderId],
    queryFn: () => getTrackedOrder(client, orderId),
  });
}

// The customers of every order the actor has loaded, with repetitions.
export function loadedCustomers(
  queryClient: QueryClient,
  actor: TrackingActor,
) {
  return queryClient
    .getQueriesData<InfiniteData<TrackedOrderList>>({
      queryKey: [...trackingKey(actor), "list"],
    })
    .flatMap(([, data]) => data?.pages ?? [])
    .flatMap((page) => page.orders.map((order) => order.customer));
}

// The sellers of every order the actor has loaded, with repetitions.
export function loadedSellers(queryClient: QueryClient, actor: TrackingActor) {
  return queryClient
    .getQueriesData<InfiniteData<TrackedOrderList>>({
      queryKey: [...trackingKey(actor), "list"],
    })
    .flatMap(([, data]) => data?.pages ?? [])
    .flatMap((page) =>
      page.orders
        .map((order) => order.seller)
        .filter((seller): seller is NonNullable<typeof seller> =>
          Boolean(seller),
        ),
    );
}
