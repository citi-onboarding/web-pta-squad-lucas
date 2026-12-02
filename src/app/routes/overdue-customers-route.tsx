import { useQueryClient } from "@tanstack/react-query";

import { identityQueryOptions } from "@/features/auth/queries/identity-query";
import { OverdueCustomersPage } from "@/features/overdue-customers/components/overdue-customers-page";

import { getApiClient } from "../api-client";

export function OverdueCustomersRoute() {
  const queryClient = useQueryClient();
  const apiClient = getApiClient();

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8">
      <OverdueCustomersPage
        client={apiClient}
        onUnauthorized={() =>
          void queryClient.refetchQueries({
            queryKey: identityQueryOptions(apiClient).queryKey,
          })
        }
      />
    </main>
  );
}
