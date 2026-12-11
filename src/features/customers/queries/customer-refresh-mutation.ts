import { mutationOptions } from "@tanstack/react-query";
import type { QueryClient } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { refreshCustomer } from "../api/refresh-customer";
import type { CustomerReader } from "../types/customer";
import { customerCardQueryOptions } from "./customer-card-query";

export function customerRefreshMutationOptions(
  client: ApiClient,
  reader: CustomerReader,
  id: string,
  queryClient: QueryClient,
) {
  const cardKey = customerCardQueryOptions(client, reader, id).queryKey;

  return mutationOptions({
    mutationKey: ["customers", "refresh", reader.id, reader.role, id],
    mutationFn: () => refreshCustomer(client, id),
    // A repeated refresh would repeat the ERP calls.
    retry: 0,
    networkMode: "always",
    // The answer is the whole card: it replaces the cached one. It is set here
    // and not in the call of `mutate`, so that it still happens when the person
    // has left the card.
    onSuccess: async (card) => {
      // A card fetch started before the refresh would overwrite it.
      await queryClient.cancelQueries({ queryKey: cardKey });
      queryClient.setQueryData(cardKey, card);
    },
  });
}
