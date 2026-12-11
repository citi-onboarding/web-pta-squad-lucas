import { useMutation, useQueryClient } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { forwardToFinance } from "../api/order-endpoints";
import type { DraftActor } from "../types/order";
import { draftQueryOptions } from "./order-queries";
import { submissionQueryKey } from "./submission-queries";

// Sends one forward per activation; the order detail reads the new status.
// Any answer reads the draft and its send again: a forwarded order is no
// longer a draft, and a failed forward may have changed, been refused, or
// no longer be a draft when the result is unknown.
export function useForwardToFinance(
  client: ApiClient,
  actor: DraftActor,
  orderId: string,
) {
  const queryClient = useQueryClient();
  const refreshDraft = () =>
    Promise.all([
      queryClient.invalidateQueries({
        queryKey: draftQueryOptions(client, actor, orderId).queryKey,
      }),
      queryClient.invalidateQueries({
        queryKey: submissionQueryKey(actor, orderId),
      }),
    ]);

  return useMutation({
    mutationFn: (body: {
      draftRevision: string;
      justification: string;
      priceConfirmationId?: string;
    }) => forwardToFinance(client, orderId, body),
    retry: false,
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ["orders", "mine"] }),
        refreshDraft(),
      ]),
    onError: refreshDraft,
  });
}
