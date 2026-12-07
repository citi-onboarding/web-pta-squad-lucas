import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { replaceDraftItems } from "../api/order-endpoints";
import type { DraftActor, DraftLine } from "../types/order";
import { draftQueryOptions } from "./order-queries";
import { submissionQueryKey } from "./submission-queries";

// Sends one full replacement at a time, always with the newest item set.
export function useAutosave(
  client: ApiClient,
  actor: DraftActor,
  draftId: string,
) {
  const queryClient = useQueryClient();
  const { mutateAsync } = useMutation({
    // The scope also serializes saves across visits to the same draft.
    scope: { id: `order-items-${draftId}` },
    mutationFn: (lines: DraftLine[]) => {
      // Checked when the request leaves, which may be after a wait in the queue.
      if (!actor.isCurrent()) {
        return Promise.reject(new Error("The draft actor changed."));
      }

      return replaceDraftItems(
        client,
        draftId,
        lines.map(({ productId, quantity }) => ({ productId, quantity })),
      );
    },
    onSuccess: (draft) =>
      queryClient.setQueryData(
        draftQueryOptions(client, actor, draftId).queryKey,
        draft,
      ),
    // A save changes the outcome and review that apply; a refused one may mean
    // that the order left the draft state.
    onSettled: () => {
      void queryClient.invalidateQueries({
        queryKey: submissionQueryKey(actor, draftId),
      });
    },
    networkMode: "always",
  });
  // Lines the server has not acknowledged yet.
  const [pending, setPending] = useState<DraftLine[] | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const latest = useRef<DraftLine[] | null>(null);
  const sending = useRef(false);

  useEffect(
    () => () => {
      // In-flight saves retain their mutation scope. A closed editor cannot
      // enqueue an older unsent edit after a new visit to the same draft.
      latest.current = null;
    },
    [],
  );

  async function flush() {
    if (sending.current) {
      return;
    }

    sending.current = true;

    while (latest.current) {
      const lines = latest.current;

      try {
        await mutateAsync(lines);
      } catch (failure) {
        setError(failure as Error);
        break;
      }

      setError(null);

      if (latest.current === lines) {
        latest.current = null;
        setPending(null);
      }
    }

    sending.current = false;
  }

  return {
    pending,
    error,
    save(lines: DraftLine[]) {
      latest.current = lines;
      setPending(lines);
      setError(null);
      void flush();
    },
    retry: () => void flush(),
  };
}
