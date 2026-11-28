import { useQuery } from "@tanstack/react-query";

import { useApiClient } from "@/shared/lib/api/api-client-context";

import { syncStatusQueryOptions } from "./sync-status-query";

export function useSyncStatus() {
  return useQuery(syncStatusQueryOptions(useApiClient()));
}
