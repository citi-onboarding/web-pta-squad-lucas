import { mutationOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { openOrderDraft } from "../api/order-draft";
import type { DraftItem } from "../api/order-draft";
import { prefersReducedMotion } from "../lib/prefers-reduced-motion";

// One animation cycle: the progress state must be seen, not flash by.
const MIN_PENDING_MS = 500;

export type OpenDraftInput = {
  draftId: string;
  customerId: string;
  items: DraftItem[];
};

export function openDraftMutationOptions(client: ApiClient) {
  return mutationOptions({
    mutationFn: async (input: OpenDraftInput) => {
      const startedAt = Date.now();
      const opened = await openOrderDraft(client, input);
      const remaining = MIN_PENDING_MS - (Date.now() - startedAt);

      if (remaining > 0 && !prefersReducedMotion()) {
        await new Promise((resolve) => setTimeout(resolve, remaining));
      }

      return opened;
    },
    // A retry is a replay on the backend with the same draft id, made by the person.
    retry: false,
    gcTime: 0,
    networkMode: "always",
  });
}
