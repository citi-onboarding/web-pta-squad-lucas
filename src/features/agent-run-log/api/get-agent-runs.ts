import type { ApiClient } from "@/shared/lib/api/create-client";

import { agentRunHistorySchema } from "../types/agent-run";

export const AGENT_RUNS_PATH = "api/v1/triage/runs";

export function getAgentRuns(client: ApiClient) {
  return client.request(AGENT_RUNS_PATH, { schema: agentRunHistorySchema });
}
