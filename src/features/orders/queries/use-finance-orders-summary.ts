import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";

import { getTrackedOrders } from "../api/tracked-order-endpoints";

export type FinanceOrdersSummary = {
  count: number;
  totalCents: number;
};

async function fetchFinanceOrdersSummary(
  client: ApiClient,
): Promise<FinanceOrdersSummary> {
  let cursor: string | null = null;
  let count = 0;
  let totalCents = 0;

  do {
    const page = await getTrackedOrders(client, {
      status: "AWAITING_FINANCE",
      cursor,
    });
    count += page.orders.length;
    totalCents += page.orders.reduce((sum, order) => sum + order.totalCents, 0);
    cursor = page.nextCursor;
  } while (cursor !== null);

  return { count, totalCents };
}

export function useFinanceOrdersSummary(
  client: ApiClient,
  onUnauthorized: () => void,
) {
  const query = useQuery({
    queryKey: ["orders", "mine", "awaiting-finance-summary"],
    queryFn: () => fetchFinanceOrdersSummary(client),
    refetchInterval: 60_000,
    refetchIntervalInBackground: false,
  });

  useEffect(() => {
    if (query.error instanceof ApiError && query.error.status === 401) {
      onUnauthorized();
    }
  }, [query.error, onUnauthorized]);

  return {
    summary: query.data,
    isError: query.isError,
    isPending: query.isPending,
  };
}
