import { useQueryClient } from "@tanstack/react-query";

import { identityQueryOptions } from "@/features/auth/queries/identity-query";
import type { User } from "@/features/auth/types/user";
import { contractsQueryOptions } from "@/features/contracts/queries/contracts-query";
import { TriageScreen } from "@/features/document-triage/components/triage-screen";

import { getApiClient } from "../api-client";

export function TriageRoute({ user }: { user: User }) {
  const queryClient = useQueryClient();
  const apiClient = getApiClient();

  return (
    <TriageScreen
      apiClient={apiClient}
      canRegisterContracts={user.role === "MANAGER"}
      // The list order and status are the server's, so it is requested again.
      onContractRegistered={() =>
        void queryClient.invalidateQueries({
          queryKey: contractsQueryOptions(apiClient).queryKey,
        })
      }
      // The page guard redirects when the new check finds no session.
      onUnauthorized={() =>
        void queryClient.refetchQueries({
          queryKey: identityQueryOptions(apiClient).queryKey,
        })
      }
      reader={{ id: user.id, role: user.role }}
    />
  );
}
