import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";

import { overdueCustomersQueryOptions } from "./overdue-customers-query";

export function useOverdueSummary(
  client: ApiClient,
  onUnauthorized: () => void,
) {
  const query = useQuery({
    ...overdueCustomersQueryOptions(client),
    refetchInterval: 60_000,
  });

  useEffect(() => {
    if (query.error instanceof ApiError && query.error.status === 401) {
      onUnauthorized();
    }
  }, [query.error, onUnauthorized]);

  return query;
}
