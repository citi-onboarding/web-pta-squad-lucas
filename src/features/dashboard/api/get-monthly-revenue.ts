import type { ApiClient } from "@/shared/lib/api/create-client";

import {
  monthlyRevenueDetailSchema,
  monthlyRevenueSchema,
} from "../types/monthly-revenue";

const path = "api/v1/dashboard/monthly-revenue";

export function getMonthlyRevenue(client: ApiClient, signal: AbortSignal) {
  return client.request(path, { schema: monthlyRevenueSchema, signal });
}

export function getMonthlyRevenueDetail(
  client: ApiClient,
  month: string,
  signal: AbortSignal,
) {
  return client.request(`${path}/${encodeURIComponent(month)}`, {
    schema: monthlyRevenueDetailSchema,
    signal,
  });
}
