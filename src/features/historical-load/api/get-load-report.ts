import type { ApiClient } from "@/shared/lib/api/create-client";

import { loadReportSchema } from "../types/load-report";

export const LOAD_REPORT_PATH = "api/v1/historical-load/report";

export function getLoadReport(client: ApiClient) {
  return client.request(LOAD_REPORT_PATH, { schema: loadReportSchema });
}
