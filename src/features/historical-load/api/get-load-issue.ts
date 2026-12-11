import type { ApiClient } from "@/shared/lib/api/create-client";

import { loadIssueSchema } from "../types/load-report";

export function loadIssuePath(id: string) {
  return `api/v1/historical-load/issues/${encodeURIComponent(id)}`;
}

export function getLoadIssue(client: ApiClient, id: string) {
  return client.request(loadIssuePath(id), { schema: loadIssueSchema });
}
