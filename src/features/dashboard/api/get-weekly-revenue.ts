import type { ApiClient } from "@/shared/lib/api/create-client";

import { weeklyRevenueSchema } from "../types/weekly-revenue";

export function getWeeklyRevenue(
  client: ApiClient,
  weekStart?: string,
  signal?: AbortSignal,
) {
  return client.request("api/v1/dashboard/weekly-revenue", {
    schema: weeklyRevenueSchema,
    params: { weekStart },
    signal,
  });
}
