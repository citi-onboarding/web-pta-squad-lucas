import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";

import { weeklyRevenueQueryOptions } from "./weekly-revenue-query";

export function useWeeklyRevenue(
  client: ApiClient,
  weekStart: string | undefined,
  onUnauthorized: () => void,
) {
  const query = useQuery(weeklyRevenueQueryOptions(client, weekStart));

  useEffect(() => {
    if (query.error instanceof ApiError && query.error.status === 401) {
      onUnauthorized();
    }
  }, [query.error, onUnauthorized]);

  return query;
}
