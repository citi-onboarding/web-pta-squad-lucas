import { queryOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { getSubmission } from "../api/order-endpoints";
import { getAccessReason, isTransient } from "../lib/failures";
import type { DraftActor } from "../types/order";

const POLL_INTERVAL_MS = 2000;

export function submissionQueryKey(actor: DraftActor, orderId: string) {
  return ["orders", "submission", actor.id, actor.role, orderId] as const;
}

export function submissionQueryOptions(
  client: ApiClient,
  actor: DraftActor,
  orderId: string,
) {
  return queryOptions({
    queryKey: submissionQueryKey(actor, orderId),
    queryFn: () => getSubmission(client, orderId),
    retry: (failures, error) => failures < 1 && isTransient(error),
    networkMode: "always",
    refetchOnMount: "always",
    // A transient failure keeps polling; lost access ends it.
    refetchInterval: ({ state }) =>
      state.data?.status === "SENDING" &&
      state.data.nextAction === "wait" &&
      !getAccessReason(state.error)
        ? POLL_INTERVAL_MS
        : false,
  });
}
