import { browserApiUrl } from "@/shared/lib/api/client";
import type { ApiClient } from "@/shared/lib/api/create-client";

import { customerSearchSchema } from "../types/customer";

const CUSTOMERS_PATH = "api/v1/customers";

export function searchCustomers(
  client: ApiClient,
  q: string,
  signal?: AbortSignal,
) {
  return client.request(CUSTOMERS_PATH, {
    params: { q },
    schema: customerSearchSchema,
    signal,
  });
}

// The file of the list for the text on screen; an empty text is left out.
export function customersExportUrl(text: string) {
  return browserApiUrl(`${CUSTOMERS_PATH}/export`, { q: text || undefined });
}
