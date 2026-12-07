import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";

import { identityQueryOptions } from "@/features/auth/queries/identity-query";
import { TriageScreen } from "@/features/document-triage/components/triage-screen";

import { getApiClient } from "../api-client";

export function TriageRoute() {
  const queryClient = useQueryClient();
  const apiClient = getApiClient();
  const navigate = useNavigate();

  return (
    <TriageScreen
      apiClient={apiClient}
      onDraftOpened={(orderId, pendingLines) =>
        void navigate(`/pedidos/${orderId}/editar`, { state: { pendingLines } })
      }
      // The page guard redirects when the new check finds no session.
      onUnauthorized={() =>
        void queryClient.refetchQueries({
          queryKey: identityQueryOptions(apiClient).queryKey,
        })
      }
    />
  );
}
