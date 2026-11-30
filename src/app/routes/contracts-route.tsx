import { useQueryClient } from "@tanstack/react-query";

import { identityQueryOptions } from "@/features/auth/queries/identity-query";
import { ContractsPage } from "@/features/contracts/components/contracts-page";

import { getApiClient } from "../api-client";

export function ContractsRoute() {
  const queryClient = useQueryClient();
  const apiClient = getApiClient();

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8">
      <ContractsPage
        client={apiClient}
        // The page guard redirects when the new check finds no session.
        onUnauthorized={() =>
          void queryClient.refetchQueries({
            queryKey: identityQueryOptions(apiClient).queryKey,
          })
        }
      />
    </main>
  );
}
