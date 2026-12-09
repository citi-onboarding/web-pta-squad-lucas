import { useMutation, useQueryClient } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { forwardToFinance } from "../api/order-endpoints";

// Sends one forward per activation; the order detail reads the new status.
export function useForwardToFinance(client: ApiClient, orderId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: { draftRevision: string; justification: string }) =>
      forwardToFinance(client, orderId, body),
    retry: false,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["orders", "mine"] }),
  });
}
