import type { ApiClient } from "@/shared/lib/api/create-client";

import { customerCardSchema } from "../types/customer";

// A refresh makes at least two ERP calls and waits on a rate limit for each,
// so it can take close to 2 minutes. The default timeout would cut it.
export const REFRESH_TIMEOUT_MS = 300_000;

export function refreshCustomer(client: ApiClient, id: string) {
  return client.request(`api/v1/customers/${encodeURIComponent(id)}/refresh`, {
    method: "POST",
    schema: customerCardSchema,
    timeoutMs: REFRESH_TIMEOUT_MS,
  });
}
