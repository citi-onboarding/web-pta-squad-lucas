import { queryOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiContractError, ApiError } from "@/shared/lib/api/errors";

import { searchCustomers } from "../api/search-customers";
import { SEARCH_RULES } from "../lib/search-rules";
import type { CustomerReader } from "../types/customer";

// Only connection and server failures can succeed when tried again.
function isTransient(error: Error) {
  if (error instanceof ApiContractError) {
    return false;
  }

  return (
    !(error instanceof ApiError) ||
    error.status >= 500 ||
    error.status === 408 ||
    error.status === 429
  );
}

export function customerSearchQueryOptions(
  client: ApiClient,
  reader: CustomerReader,
  text: string,
) {
  return queryOptions({
    // The answer depends on who asks, so no one reads another person's cache.
    queryKey: ["customers", "search", reader.id, reader.role, text],
    queryFn: () => searchCustomers(client, text),
    enabled: text.length >= SEARCH_RULES.minLength,
    retry: (failures, error) => failures < 1 && isTransient(error),
    // An offline browser must fail with a connection message, not wait forever.
    networkMode: "always",
  });
}
