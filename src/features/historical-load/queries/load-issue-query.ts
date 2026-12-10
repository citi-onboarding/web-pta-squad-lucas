import { queryOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { getLoadIssue } from "../api/get-load-issue";

// The detail of one problem, requested only while its dialog is open. A
// failure is retried only by the explicit "Tentar novamente", so a `404`
// answers at once.
export function loadIssueQueryOptions(client: ApiClient, id: string) {
  return queryOptions({
    queryKey: ["historical-load", "issue", id] as const,
    queryFn: () => getLoadIssue(client, id),
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: false,
  });
}
