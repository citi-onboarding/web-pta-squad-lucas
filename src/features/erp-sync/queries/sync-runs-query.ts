import { queryOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { getSyncRuns } from "../api/get-sync-runs";

const RUNNING_REFRESH_MS = 10_000;

// The admin token is a secret and not a response input, so it is not in the key.
export const SYNC_RUNS_QUERY_KEY = ["erp-sync", "runs"] as const;

export function syncRunsQueryOptions(client: ApiClient) {
  return queryOptions({
    queryKey: SYNC_RUNS_QUERY_KEY,
    queryFn: () => getSyncRuns(client),
    retry: false,
    // Admin rows must not outlive the screen that asked for them.
    gcTime: 0,
    refetchInterval: (query) =>
      query.state.data?.some((run) => run.result === null)
        ? RUNNING_REFRESH_MS
        : false,
  });
}
