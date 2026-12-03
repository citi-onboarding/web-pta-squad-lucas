import { useQueryClient } from "@tanstack/react-query";
import { Link, useParams, useSearchParams } from "react-router-dom";

import { identityQueryOptions } from "@/features/auth/queries/identity-query";
import type { User } from "@/features/auth/types/user";
import { LastSyncBadge } from "@/features/erp-sync/components/last-sync-badge";
import { DraftEditor } from "@/features/orders/components/draft-editor";
import { DraftSelector } from "@/features/orders/components/draft-selector";

import { getApiClient } from "../api-client";
import { AppShell } from "../layout/app-shell";

export function OrderBuilderRoute({ user }: { user: User }) {
  const queryClient = useQueryClient();
  const apiClient = getApiClient();
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const customerId = searchParams.get("clienteId");
  // The page guard redirects when the new check finds no session.
  const checkSession = () =>
    void queryClient.refetchQueries({
      queryKey: identityQueryOptions(apiClient).queryKey,
    });

  return (
    <AppShell banner={<LastSyncBadge apiClient={apiClient} />} user={user}>
      <main className="mx-auto w-full max-w-2xl px-4 py-8">
        {user.role !== "SELLER" ? (
          <p>Você não tem acesso a esta página</p>
        ) : id ? (
          <DraftEditor
            client={apiClient}
            draftId={id}
            key={id}
            onSessionRefused={checkSession}
          />
        ) : customerId ? (
          <DraftSelector
            client={apiClient}
            customerId={customerId}
            key={customerId}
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
