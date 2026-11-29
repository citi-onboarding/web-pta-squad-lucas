import { queryOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { getSyncStatus } from "../api/get-sync-status";

const SYNC_STATUS_REFRESH_MS = 60_000;

export function syncStatusQueryOptions(client: ApiClient) {
  return queryOptions({
    queryKey: ["erp-sync", "status"],
    queryFn: () => getSyncStatus(client),
    staleTime: SYNC_STATUS_REFRESH_MS,
    refetchInterval: SYNC_STATUS_REFRESH_MS,
  });
}
