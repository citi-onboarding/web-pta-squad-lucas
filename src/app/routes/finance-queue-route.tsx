import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";

import { identityQueryOptions } from "@/features/auth/queries/identity-query";
import type { User } from "@/features/auth/types/user";
import { FinanceQueuePage } from "@/features/finance-queue/components/finance-queue-page";

import { getApiClient } from "../api-client";

export function FinanceQueueRoute({ user }: { user: User }) {
  const queryClient = useQueryClient();
  const client = getApiClient();
  const checkIdentity = useCallback(() => {
    void queryClient.refetchQueries({
      queryKey: identityQueryOptions(client).queryKey,
    });
  }, [client, queryClient]);

  return (
    <main
      className="mx-auto w-full max-w-5xl min-w-0 px-4 py-8"
      data-surface="tinted"
    >
      <FinanceQueuePage
        client={client}
        onUnauthorized={checkIdentity}
        viewerId={user.id}
      />
    </main>
  );
}
