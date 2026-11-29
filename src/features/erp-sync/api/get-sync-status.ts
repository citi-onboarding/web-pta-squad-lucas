import type { ApiClient } from "@/shared/lib/api/create-client";

import { syncStatusSchema } from "../types/sync-status";

export const SYNC_STATUS_PATH = "api/v1/sync/status";

export function getSyncStatus(client: ApiClient) {
  return client.request(SYNC_STATUS_PATH, { schema: syncStatusSchema });
}
