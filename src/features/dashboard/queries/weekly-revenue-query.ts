import { queryOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";

import { getWeeklyRevenue } from "../api/get-weekly-revenue";

export function weeklyRevenueQueryOptions(
  client: ApiClient,
  weekStart?: string,
  refreshMs = 60_000,
) {
  return queryOptions({
    queryKey: ["dashboard", "weekly-revenue", weekStart ?? "current"],
    queryFn: ({ signal }) => getWeeklyRevenue(client, weekStart, signal),
    staleTime: refreshMs,
    refetchInterval: refreshMs,
    retry: (failureCount, error) =>
      failureCount < 1 && !(error instanceof ApiError && error.status === 401),
  });
}
