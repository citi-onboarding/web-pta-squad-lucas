import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import {
  approveOrder,
  getFinanceQueue,
  rejectOrder,
} from "../api/finance-queue-endpoints";

const queueKey = (viewerId: string) =>
  ["finance-queue", "list", viewerId] as const;

export function useFinanceQueue(client: ApiClient, viewerId: string) {
  return useQuery({
    queryKey: queueKey(viewerId),
    queryFn: ({ signal }) => getFinanceQueue(client, signal),
    retry: false,
  });
}

// Each decision reads the queue again, also after a conflict: another finance
// user may have decided first. The tracked orders, which the orders feature
// keys under ["orders", "mine"], show the new status too.
export function useFinanceDecisions(client: ApiClient, viewerId: string) {
  const queryClient = useQueryClient();
  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queueKey(viewerId) }),
      queryClient.invalidateQueries({ queryKey: ["orders", "mine"] }),
    ]);
  const approve = useMutation({
    mutationFn: (orderId: string) => approveOrder(client, orderId),
    retry: false,
    onSettled: refresh,
  });
  const reject = useMutation({
    mutationFn: ({ orderId, reason }: { orderId: string; reason: string }) =>
      rejectOrder(client, orderId, reason),
    retry: false,
    onSettled: refresh,
  });

  return { approve, reject };
}
