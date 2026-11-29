import { useQueryClient } from "@tanstack/react-query";

import { identityQueryOptions } from "@/features/auth/queries/identity-query";
import { SyncRunsScreen } from "@/features/erp-sync/components/sync-runs-screen";

import { getApiClient } from "../api-client";

export function SyncRunsRoute() {
  const queryClient = useQueryClient();
  const apiClient = getApiClient();

  return (
    <SyncRunsScreen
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
