import { useQueryClient } from "@tanstack/react-query";

import { identityQueryOptions } from "@/features/auth/queries/identity-query";
import { LoadReportScreen } from "@/features/historical-load/components/load-report-screen";

import { getApiClient } from "../api-client";

export function HistoricalLoadRoute() {
  const queryClient = useQueryClient();
  const apiClient = getApiClient();

  return (
    <LoadReportScreen
      apiClient={apiClient}
      // The page guard redirects when the new check finds no session.
      onUnauthorized={() =>
        void queryClient.refetchQueries({
          queryKey: identityQueryOptions(apiClient).queryKey,
        })
      }
    />
  );
}
