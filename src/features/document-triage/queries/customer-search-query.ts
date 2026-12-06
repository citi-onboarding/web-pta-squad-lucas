import { queryOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { searchCustomers } from "../api/search-customers";
import { CUSTOMER_SEARCH_RULES } from "../lib/customer-search-rules";
import type { CustomerReader } from "../types/customer-search";

export function customerSearchQueryOptions(
  client: ApiClient,
  reader: CustomerReader,
  text: string,
) {
  return queryOptions({
    // The answer depends on who asks, so no one reads another person's cache.
    queryKey: [
      "document-triage",
      "customer-search",
      reader.id,
      reader.role,
      text,
    ],
    queryFn: ({ signal }) => searchCustomers(client, text, signal),
    enabled: text.length >= CUSTOMER_SEARCH_RULES.minLength,
    // The person retries with "Tentar novamente".
    retry: false,
    // An offline browser must fail with a connection message, not wait forever.
    networkMode: "always",
  });
}
