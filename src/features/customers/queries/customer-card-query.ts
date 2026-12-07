import { queryOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { getCustomer } from "../api/get-customer";
import { isTransient } from "../lib/is-transient";
import type { CustomerReader } from "../types/customer";

export function customerCardQueryOptions(
  client: ApiClient,
  reader: CustomerReader,
  id: string,
) {
  return queryOptions({
    queryKey: ["customers", "card", reader.id, reader.role, id],
    queryFn: () => getCustomer(client, id),
    // Credit changes between openings, so each one asks again.
    refetchOnMount: "always",
    retry: (failures, error) => failures < 1 && isTransient(error),
    networkMode: "always",
  });
}
