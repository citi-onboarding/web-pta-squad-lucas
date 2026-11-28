import type { ApiClient } from "@/shared/lib/api/create-client";

import { syncRunListSchema } from "../types/sync-run";

export const SYNC_RUNS_PATH = "api/v1/sync/runs";

export function getSyncRuns(client: ApiClient) {
  return client.request(SYNC_RUNS_PATH, { schema: syncRunListSchema });
}
