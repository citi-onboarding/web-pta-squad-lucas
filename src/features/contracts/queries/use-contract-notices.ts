import { useQuery } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { summarizeContractNotices } from "../lib/contract-notices";
import { contractsQueryOptions } from "./contracts-query";

export function useContractNotices(client: ApiClient, enabled = true) {
  const query = useQuery({ ...contractsQueryOptions(client), enabled });
  return {
    isError: query.isError,
    isPending: query.isPending,
    notices: query.data ? summarizeContractNotices(query.data) : undefined,
  };
}
