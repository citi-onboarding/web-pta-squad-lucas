import { useMutation, useQueryClient } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { isSessionRefusal } from "../lib/refresh-failure";
import type { CustomerReader } from "../types/customer";
import { customerRefreshMutationOptions } from "./customer-refresh-mutation";

// The refresh of one card. A refused session is kept apart from the other
// failures: the page treats it as the failure of the card.
export function useCustomerRefresh(
  client: ApiClient,
  reader: CustomerReader,
  customerId: string,
) {
  const queryClient = useQueryClient();
  const mutation = useMutation(
    customerRefreshMutationOptions(client, reader, customerId, queryClient),
  );
  const error = mutation.error;
  const refusal = error && isSessionRefusal(error) ? error : null;

  return {
    isPending: mutation.isPending,
    refusal,
    failure: refusal ? null : error,
    // A second request while one is in flight would repeat the ERP calls.
    refresh: () => {
      if (!mutation.isPending) {
        mutation.mutate();
      }
    },
    reset: mutation.reset,
  };
}
