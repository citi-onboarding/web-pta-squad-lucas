import { queryOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { getLoadReport } from "../api/get-load-report";

// The session is sent as a cookie, so it is not a response input in the key.
export const LOAD_REPORT_QUERY_KEY = ["historical-load", "report"] as const;

// The report changes only when the load runs again, so it is requested once;
// a failure is retried only by the explicit "Tentar novamente".
export function loadReportQueryOptions(client: ApiClient) {
  return queryOptions({
    queryKey: LOAD_REPORT_QUERY_KEY,
    queryFn: () => getLoadReport(client),
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: false,
  });
}
