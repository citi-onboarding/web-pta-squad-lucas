import type { ApiClient } from "@/shared/lib/api/create-client";

import { customerCardSchema } from "../types/customer";

export function getCustomer(client: ApiClient, id: string) {
  return client.request(`api/v1/customers/${encodeURIComponent(id)}`, {
    schema: customerCardSchema,
  });
}
