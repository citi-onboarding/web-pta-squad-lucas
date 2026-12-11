import type { ApiClient } from "@/shared/lib/api/create-client";

import {
  trackedOrderListSchema,
  trackedOrderSchema,
} from "../types/tracked-order";
import type { TrackedOrderFilters } from "../types/tracked-order";

const MY_ORDERS_PATH = "api/v1/orders/mine";

// Absent values are left out of the address by the client.
export function getTrackedOrders(
  client: ApiClient,
  {
    customerId,
    sellerId,
    status,
    cursor,
  }: TrackedOrderFilters & { cursor?: string | null },
) {
  return client.request(MY_ORDERS_PATH, {
    params: { customerId, sellerId, status, cursor },
    schema: trackedOrderListSchema,
  });
}

export function getTrackedOrder(client: ApiClient, orderId: string) {
  return client.request(`${MY_ORDERS_PATH}/${encodeURIComponent(orderId)}`, {
    schema: trackedOrderSchema,
  });
}
