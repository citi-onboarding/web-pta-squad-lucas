import { queryOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { getDraft, getDrafts, searchProducts } from "../api/order-endpoints";
import { isTransient } from "../lib/failures";

// A refusal will not change by asking again; only transient failures retry.
const shared = {
  retry: (failures: number, error: Error) => failures < 1 && isTransient(error),
  // An offline browser must fail with a connection message, not wait forever.
  networkMode: "always",
} as const;

export function draftsQueryOptions(client: ApiClient, customerId: string) {
  return queryOptions({
    ...shared,
    queryKey: ["orders", "drafts", customerId, "DRAFT"],
    queryFn: () => getDrafts(client, customerId),
    refetchOnMount: "always",
  });
}

export function draftQueryOptions(client: ApiClient, draftId: string) {
  return queryOptions({
    ...shared,
    queryKey: ["orders", "draft", draftId],
    queryFn: () => getDraft(client, draftId),
    refetchOnMount: "always",
  });
}

export function productsQueryOptions(client: ApiClient, query: string) {
  return queryOptions({
    ...shared,
    queryKey: ["orders", "products", query],
    queryFn: () => searchProducts(client, query),
    enabled: query !== "",
  });
}
