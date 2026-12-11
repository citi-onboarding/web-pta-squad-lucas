import { useMutation, useQueryClient } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { forwardToFinance } from "../api/order-endpoints";
import type { DraftActor } from "../types/order";
import { draftQueryOptions } from "./order-queries";
import { submissionQueryKey } from "./submission-queries";

// Sends one forward per activation; the order detail reads the new status.
// A failed forward reads the draft again: it may have changed, been refused,
// or no longer be a draft when the result is unknown.
export function useForwardToFinance(
  client: ApiClient,
  actor: DraftActor,
  orderId: string,
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: {
      draftRevision: string;
      justification: string;
      priceConfirmationId?: string;
    }) => forwardToFinance(client, orderId, body),
    retry: false,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["orders", "mine"] }),
    onError: () =>
      Promise.all([
        queryClient.invalidateQueries({
          queryKey: draftQueryOptions(client, actor, orderId).queryKey,
        }),
        queryClient.invalidateQueries({
          queryKey: submissionQueryKey(actor, orderId),
        }),
      ]),
  });
}
