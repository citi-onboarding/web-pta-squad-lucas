import { queryOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { getContracts } from "../api/get-contracts";

export function contractsQueryOptions(client: ApiClient) {
  return queryOptions({
    queryKey: ["contracts"],
    queryFn: () => getContracts(client),
    // An offline browser must fail with a connection message, not wait forever.
    networkMode: "always",
  });
}
