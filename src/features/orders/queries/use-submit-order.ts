import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef } from "react";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { submitOrder } from "../api/order-endpoints";
import { getAccessReason, getRefusal } from "../lib/failures";
import type { Draft, DraftActor } from "../types/order";
import type { SubmitBody } from "../types/submission";
import { draftQueryOptions } from "./order-queries";
import { submissionQueryKey } from "./submission-queries";

// `draft` is the reviewed content, or null for a recovery action.
type Submit = { body: SubmitBody; draft: Draft | null };

// Refusals that leave the reviewed draft as it was.
const draftRefusals = new Set([
  "order-credit-blocked",
  "order-items-invalid",
  "order-erp-refused",
]);

// Sends only on explicit activation and never repeats a request by itself.
export function useSubmitOrder(
  client: ApiClient,
  actor: DraftActor,
  orderId: string,
) {
  const queryClient = useQueryClient();
  const submissionKey = submissionQueryKey(actor, orderId);
  const draftKey = draftQueryOptions(client, actor, orderId).queryKey;
  const running = useRef(false);
  const mutation = useMutation({
    mutationFn: ({ body }: Submit) =>
      actor.isCurrent()
        ? submitOrder(client, orderId, body)
        : Promise.reject(new Error("The draft actor changed.")),
    retry: false,
    networkMode: "always",
    onSuccess: async (submission) => {
      // An older read must not replace this answer.
      await queryClient.cancelQueries({ queryKey: submissionKey });
      queryClient.setQueryData(submissionKey, submission);
    },
    // The mutation stays pending until the persisted state is read again.
    onError: async (error, { draft }) => {
      if (!actor.isCurrent() || getAccessReason(error)) {
        return;
      }

      const code = getRefusal(error)?.code;

      if (draft && code && draftRefusals.has(code)) {
        return;
      }

      const reads = [
        queryClient.refetchQueries({ queryKey: submissionKey, exact: true }),
      ];

      if (code === "order-draft-changed" || code === "order-price-changed") {
        reads.push(
          queryClient.refetchQueries({ queryKey: draftKey, exact: true }),
        );
      }

      await Promise.all(reads);
    },
    onSettled: () => {
      running.current = false;
    },
  });

  return {
    ...mutation,
    submit(request: Submit) {
      // Guards repeated activation before the pending state renders.
      if (!running.current) {
        running.current = true;
        mutation.mutate(request);
      }
    },
  };
}
