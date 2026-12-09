import { queryOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { getAgentRuns } from "../api/get-agent-runs";

// The session is sent as a cookie, so it is not a response input in the key.
export const AGENT_RUNS_QUERY_KEY = ["agent-run-log", "runs"] as const;

export function agentRunsQueryOptions(client: ApiClient) {
  return queryOptions({
    queryKey: AGENT_RUNS_QUERY_KEY,
    queryFn: () => getAgentRuns(client),
    retry: false,
    // Admin rows must not outlive the screen that asked for them.
    gcTime: 0,
  });
}
