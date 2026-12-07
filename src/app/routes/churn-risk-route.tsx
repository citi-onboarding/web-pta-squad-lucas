import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";

import { identityQueryOptions } from "@/features/auth/queries/identity-query";
import type { User } from "@/features/auth/types/user";
import { ChurnRiskPage } from "@/features/churn-risk/components/churn-risk-page";
import { LastSyncBadge } from "@/features/erp-sync/components/last-sync-badge";

import { getApiClient } from "../api-client";

export function ChurnRiskRoute({ user }: { user: User }) {
  const queryClient = useQueryClient();
  const client = getApiClient();
  const checkIdentity = useCallback(() => {
    void queryClient.refetchQueries({
      queryKey: identityQueryOptions(client).queryKey,
    });
  }, [client, queryClient]);

  return (
    <main className="mx-auto w-full max-w-7xl min-w-0 px-4 py-8">
      <ChurnRiskPage
        client={client}
        viewerId={user.id}
        sellerView={user.role === "SELLER"}
        syncBadge={<LastSyncBadge apiClient={client} variant="pill" />}
        onUnauthorized={checkIdentity}
      />
    </main>
  );
}
