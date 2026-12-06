import { useQueryClient } from "@tanstack/react-query";

import { identityQueryOptions } from "@/features/auth/queries/identity-query";
import type { User } from "@/features/auth/types/user";
import { CustomerSearchPage } from "@/features/customers/components/customer-search-page";

import { getApiClient } from "../api-client";

export function CustomersRoute({ user }: { user: User }) {
  const queryClient = useQueryClient();
  const apiClient = getApiClient();

  return (
    <CustomerSearchPage
      client={apiClient}
      // The page guard redirects when the new check finds no session.
      onSessionRefused={() =>
        void queryClient.refetchQueries({
          queryKey: identityQueryOptions(apiClient).queryKey,
        })
      }
      reader={user}
    />
  );
}
