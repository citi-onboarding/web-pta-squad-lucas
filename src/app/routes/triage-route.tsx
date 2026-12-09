import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useBlocker, useNavigate } from "react-router-dom";

import { identityQueryOptions } from "@/features/auth/queries/identity-query";
import type { User } from "@/features/auth/types/user";
import { contractsQueryOptions } from "@/features/contracts/queries/contracts-query";
import { DiscardChangesDialog } from "@/features/document-triage/components/discard-changes-dialog";
import { TriageScreen } from "@/features/document-triage/components/triage-screen";

import { getApiClient } from "../api-client";

export function TriageRoute({ user }: { user: User }) {
  const queryClient = useQueryClient();
  const apiClient = getApiClient();
  const navigate = useNavigate();
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  // Signing out and an ended session always reach the sign-in page.
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      hasUnsavedChanges &&
      nextLocation.pathname !== currentLocation.pathname &&
      nextLocation.pathname !== "/entrar",
  );

  return (
    <>
      <TriageScreen
        apiClient={apiClient}
        canRegisterContracts={user.role === "MANAGER"}
        // The list order and status are the server's, so it is requested again.
        onContractRegistered={() =>
          void queryClient.invalidateQueries({
            queryKey: contractsQueryOptions(apiClient).queryKey,
          })
        }
        onDraftOpened={(orderId, pendingLines) =>
          void navigate(`/pedidos/${orderId}/editar`, {
            state: { pendingLines },
          })
        }
        // The page guard redirects when the new check finds no session.
        onUnauthorized={() =>
          void queryClient.refetchQueries({
            queryKey: identityQueryOptions(apiClient).queryKey,
          })
        }
        onUnsavedChange={setHasUnsavedChanges}
        reader={{ id: user.id, role: user.role }}
      />
      {blocker.state === "blocked" ? (
        <DiscardChangesDialog
          onDiscard={() => blocker.proceed()}
          onKeep={() => blocker.reset()}
        />
      ) : null}
    </>
  );
}
