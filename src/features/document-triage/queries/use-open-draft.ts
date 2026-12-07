import { useMutation } from "@tanstack/react-query";
import { useRef } from "react";

import type { ApiClient } from "@/shared/lib/api/create-client";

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
  // One draft id per review, kept while the person retries after a failure.
  const draftId = useRef<string | null>(null);
  const inFlight = useRef(false);

  function open({ customerId, items, pendingLines }: OpenRequest) {
    if (inFlight.current) {
      return;
    }

    inFlight.current = true;
    draftId.current ??= crypto.randomUUID();
    mutation.mutate(
      { draftId: draftId.current, customerId, items },
      {
        onSuccess: ({ id }) => onOpened(id, pendingLines),
        onSettled: () => {
          inFlight.current = false;
        },
      },
    );
  }

  // A new review starts with a new draft id and no failure.
  function reset() {
    draftId.current = null;
    mutation.reset();
  }

  return {
    open,
    reset,
    isPending: mutation.isPending,
    failure: mutation.error ? getOpenDraftFailure(mutation.error) : null,
  };
}
