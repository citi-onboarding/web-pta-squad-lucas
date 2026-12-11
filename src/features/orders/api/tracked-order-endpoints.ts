import { browserApiUrl } from "@/shared/lib/api/client";
import type { ApiClient } from "@/shared/lib/api/create-client";

import {
  trackedOrderListSchema,
  trackedOrderSchema,
} from "../types/tracked-order";
import type { TrackedOrderFilters } from "../types/tracked-order";

const MY_ORDERS_PATH = "api/v1/orders/mine";

type ListQuery = TrackedOrderFilters & { cursor?: string | null };

// What the list asks for. Absent values are left out of the address.
function listParams({ customerId, sellerId, status, cursor }: ListQuery) {
  return { customerId, sellerId, status, cursor };
}

export function getTrackedOrders(client: ApiClient, query: ListQuery) {
  return client.request(MY_ORDERS_PATH, {
    params: listParams(query),
    schema: trackedOrderListSchema,
  });
}

// The file of the list for the filters on screen: the parameters of the list
// itself, and never a cursor, because the file is not paged.
export function trackedOrdersExportUrl(filters: TrackedOrderFilters) {
  return browserApiUrl(
    `${MY_ORDERS_PATH}/export`,
    listParams({
      customerId: filters.customerId,
      sellerId: filters.sellerId,
      status: filters.status,
    }),
  );
}

export function getTrackedOrder(client: ApiClient, orderId: string) {
  return client.request(`${MY_ORDERS_PATH}/${encodeURIComponent(orderId)}`, {
    schema: trackedOrderSchema,
  });
}
