import { skipToken, useQuery } from "@tanstack/react-query";
import { useEffect } from "react";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";

import {
  getMonthlyRevenue,
  getMonthlyRevenueDetail,
} from "../api/get-monthly-revenue";

function useUnauthorizedEffect(error: unknown, onUnauthorized: () => void) {
  useEffect(() => {
    if (error instanceof ApiError && error.status === 401) {
      onUnauthorized();
    }
  }, [error, onUnauthorized]);
}

export function useMonthlyRevenueSeries(
  client: ApiClient,
  onUnauthorized: () => void,
) {
  const series = useQuery({
    queryKey: ["dashboard", "monthly-revenue", "series"],
    queryFn: ({ signal }) => getMonthlyRevenue(client, signal),
  });
  useUnauthorizedEffect(series.error, onUnauthorized);
  return series;
}

export function useMonthlyRevenueDetail(
  client: ApiClient,
  month: string | null,
  onUnauthorized: () => void,
) {
  const detail = useQuery({
    queryKey: ["dashboard", "monthly-revenue", month],
    queryFn:
      month === null
        ? skipToken
        : ({ signal }) => getMonthlyRevenueDetail(client, month, signal),
  });
  useUnauthorizedEffect(detail.error, onUnauthorized);
  return detail;
}
