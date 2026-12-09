import { useMutation } from "@tanstack/react-query";
import { useRef } from "react";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { DraftItemsError } from "../api/order-draft";
import { getOpenDraftFailure } from "../lib/open-draft-failure";
import { isUnauthorized } from "../lib/is-unauthorized";
import type { OpenRequest, PendingLine } from "../types/triage";
import { openDraftMutationOptions } from "./open-draft-mutation";

type Options = {
  apiClient: ApiClient;
  onOpened: (orderId: string, pendingLines: PendingLine[]) => void;
  onUnauthorized: () => void;
};

export function useOpenDraft({ apiClient, onOpened, onUnauthorized }: Options) {
  const mutation = useMutation({
    ...openDraftMutationOptions(apiClient),
    onError: (failure) => {
      if (isUnauthorized(failure)) {
        onUnauthorized();
      }
    },
  });
  // One draft id per review and customer, kept while the person retries after
  // a failure; the backend refuses the same id for another customer.
  const draftId = useRef<{ id: string; customerId: string } | null>(null);
  const inFlight = useRef(false);

  function open({ customerId, items, pendingLines }: OpenRequest) {
    if (inFlight.current) {
      return;
    }

    inFlight.current = true;
    if (draftId.current?.customerId !== customerId) {
      draftId.current = { id: crypto.randomUUID(), customerId };
    }
    mutation.mutate(
      { draftId: draftId.current.id, customerId, items },
      {
        onSuccess: ({ id }) => onOpened(id, pendingLines),
        onSettled: () => {
          inFlight.current = false;
        },
      },
    );
  }

  // A new review starts with no failure, and with a new draft id unless the
  // draft was already created without its items: the next attempt fills that
  // draft for the same customer instead of creating another one.
  function reset() {
    if (!(mutation.error instanceof DraftItemsError)) {
      draftId.current = null;
    }
    // The observer stops reporting after the reset, so the guard is cleared here.
    inFlight.current = false;
    mutation.reset();
  }

  return {
    open,
    reset,
    isPending: mutation.isPending,
    // A refused session is handled by the application, without a message here.
    failure:
      mutation.error && !isUnauthorized(mutation.error)
        ? getOpenDraftFailure(mutation.error)
        : null,
  };
}
