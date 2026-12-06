import { queryOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { searchCustomers } from "../api/search-customers";
import { isTransient } from "../lib/is-transient";
import { SEARCH_RULES } from "../lib/search-rules";
import type { CustomerReader } from "../types/customer";

export function customerSearchQueryOptions(
  client: ApiClient,
  reader: CustomerReader,
  text: string,
) {
  return queryOptions({
    // The answer depends on who asks, so no one reads another person's cache.
    queryKey: ["customers", "search", reader.id, reader.role, text],
    // A text that is no longer searched has its request cancelled.
    queryFn: ({ signal }) => searchCustomers(client, text, signal),
    enabled: text.length >= SEARCH_RULES.minLength,
    retry: (failures, error) => failures < 1 && isTransient(error),
    // An offline browser must fail with a connection message, not wait forever.
    networkMode: "always",
  });
}
