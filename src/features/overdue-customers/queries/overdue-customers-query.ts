import { queryOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { getOverdueCustomers } from "../api/get-overdue-customers";

export function overdueCustomersQueryOptions(
  client: ApiClient,
  sellerId?: string | null,
) {
  const normalizedSeller = sellerId || null;
  return queryOptions({
    queryKey: ["overdue-customers", { sellerId: normalizedSeller }] as const,
    queryFn: () => getOverdueCustomers(client, normalizedSeller),
  });
}
