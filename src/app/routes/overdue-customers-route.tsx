import { useQueryClient } from "@tanstack/react-query";

import { identityQueryOptions } from "@/features/auth/queries/identity-query";
import { LastSyncBadge } from "@/features/erp-sync/components/last-sync-badge";
import { OverdueCustomersPage } from "@/features/overdue-customers/components/overdue-customers-page";

import { getApiClient } from "../api-client";

export function OverdueCustomersRoute({ userName }: { userName?: string }) {
  const queryClient = useQueryClient();
  const apiClient = getApiClient();

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8">
      <OverdueCustomersPage
        client={apiClient}
        headerAccessory={<LastSyncBadge apiClient={apiClient} variant="pill" />}
        onUnauthorized={() =>
          void queryClient.refetchQueries({
            queryKey: identityQueryOptions(apiClient).queryKey,
          })
        }
        userName={userName}
      />
    </main>
  );
}
