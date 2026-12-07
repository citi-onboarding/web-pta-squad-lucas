import type { ApiClient } from "@/shared/lib/api/create-client";

import { overdueCustomersResponseSchema } from "../types/overdue-customer";

export const OVERDUE_CUSTOMERS_PATH = "api/v1/overdue-customers";

export function getOverdueCustomers(
  client: ApiClient,
  sellerId?: string | null,
) {
  const path = sellerId
    ? `${OVERDUE_CUSTOMERS_PATH}?sellerId=${encodeURIComponent(sellerId)}`
    : OVERDUE_CUSTOMERS_PATH;
  return client.request(path, { schema: overdueCustomersResponseSchema });
}
