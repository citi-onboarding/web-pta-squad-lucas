import { useQueryClient } from "@tanstack/react-query";

import type { User } from "@/features/auth/types/user";
import { identityQueryOptions } from "@/features/auth/queries/identity-query";
import { UsersPage } from "@/features/user-administration/components/users-page";

import { getApiClient } from "../api-client";

export function UsersRoute({ user }: { user: User }) {
  const queryClient = useQueryClient();
  const apiClient = getApiClient();

  return (
    <UsersPage
      apiClient={apiClient}
      currentUserId={user.id}
      // The page guard redirects when the new check finds no session.
      onUnauthorized={() =>
        void queryClient.refetchQueries({
          queryKey: identityQueryOptions(apiClient).queryKey,
        })
      }
    />
  );
}
