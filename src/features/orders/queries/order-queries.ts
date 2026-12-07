import { queryOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { getDraft, getDrafts, searchProducts } from "../api/order-endpoints";
import { isTransient } from "../lib/failures";
import type { DraftActor } from "../types/order";

// A refusal will not change by asking again; only transient failures retry.
export const orderQueryRules = {
  retry: (failures: number, error: Error) => failures < 1 && isTransient(error),
  // An offline browser must fail with a connection message, not wait forever.
  networkMode: "always",
} as const;

export function draftsQueryOptions(
  client: ApiClient,
  actor: DraftActor,
  customerId: string,
) {
  return queryOptions({
    ...orderQueryRules,
    queryKey: ["orders", "drafts", actor.id, actor.role, customerId, "DRAFT"],
    queryFn: () => getDrafts(client, customerId),
    refetchOnMount: "always",
  });
}

export function draftQueryOptions(
  client: ApiClient,
  actor: DraftActor,
  draftId: string,
) {
  return queryOptions({
    ...orderQueryRules,
    queryKey: ["orders", "draft", actor.id, actor.role, draftId],
    queryFn: () => getDraft(client, draftId),
    refetchOnMount: "always",
  });
}

export function productsQueryOptions(client: ApiClient, query: string) {
  return queryOptions({
    ...orderQueryRules,
    queryKey: ["orders", "products", query],
    queryFn: () => searchProducts(client, query),
    enabled: query !== "",
  });
}
