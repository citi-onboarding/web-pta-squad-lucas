import { useQueryClient } from "@tanstack/react-query";
import { Link, useParams, useSearchParams } from "react-router-dom";

import { identityQueryOptions } from "@/features/auth/queries/identity-query";
import type { User } from "@/features/auth/types/user";
import { LastSyncBadge } from "@/features/erp-sync/components/last-sync-badge";
import { DraftEditor } from "@/features/orders/components/draft-editor";
import { DraftSelector } from "@/features/orders/components/draft-selector";
import type { DraftActor } from "@/features/orders/types/order";

import { getApiClient } from "../api-client";
import { AppShell } from "../layout/app-shell";

export function OrderBuilderRoute({ user }: { user: User }) {
  const queryClient = useQueryClient();
  const apiClient = getApiClient();
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const customerId = searchParams.get("clienteId");
  const canBuildOrders = user.role === "SELLER" || user.role === "MANAGER";
  // Draft controls remount with a new actor, so pending state never crosses over.
  const actorKey = `${user.id}:${user.role}`;
  const actor: DraftActor = {
    id: user.id,
    role: user.role,
    isCurrent: () => {
      const confirmed = queryClient.getQueryData(
        identityQueryOptions(apiClient).queryKey,
      );

      return confirmed?.id === user.id && confirmed.role === user.role;
    },
  };
  // The page guard redirects when the new check finds no session.
  const checkSession = () =>
    void queryClient.refetchQueries({
      queryKey: identityQueryOptions(apiClient).queryKey,
    });

  return (
    <AppShell banner={<LastSyncBadge apiClient={apiClient} />} user={user}>
      <main className="mx-auto w-full max-w-2xl px-4 py-8">
        {!canBuildOrders ? (
          <p>Você não tem acesso a esta página</p>
        ) : id ? (
          <DraftEditor
            actor={actor}
            client={apiClient}
            draftId={id}
            key={`${actorKey}:${id}`}
            onSessionRefused={checkSession}
          />
        ) : customerId ? (
          <DraftSelector
            actor={actor}
            client={apiClient}
            customerId={customerId}
            key={`${actorKey}:${customerId}`}
            onSessionRefused={checkSession}
          />
        ) : (
          <p>
            Escolha um cliente para montar o pedido.{" "}
            <Link className="underline" to="/clientes">
              Ir para clientes
            </Link>
          </p>
        )}
      </main>
    </AppShell>
  );
}
