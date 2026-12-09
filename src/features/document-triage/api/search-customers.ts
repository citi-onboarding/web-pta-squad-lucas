import type { ApiClient } from "@/shared/lib/api/create-client";

import { customerSearchSchema } from "../types/customer-search";

export function searchCustomers(
  client: ApiClient,
  q: string,
  signal?: AbortSignal,
) {
  return client.request("api/v1/customers", {
    params: { q },
    schema: customerSearchSchema,
    signal,
  });
}
