import { useQueryClient } from "@tanstack/react-query";

import { identityQueryOptions } from "@/features/auth/queries/identity-query";
import type { User } from "@/features/auth/types/user";
import { TriageScreen } from "@/features/document-triage/components/triage-screen";

import { getApiClient } from "../api-client";

export function TriageRoute({ user }: { user: User }) {
  const queryClient = useQueryClient();
  const apiClient = getApiClient();

  return (
    <TriageScreen
      apiClient={apiClient}
      canRegisterContracts={user.role === "MANAGER"}
      // The page guard redirects when the new check finds no session.
      onUnauthorized={() =>
        void queryClient.refetchQueries({
          queryKey: identityQueryOptions(apiClient).queryKey,
        })
      }
    />
  );
}
