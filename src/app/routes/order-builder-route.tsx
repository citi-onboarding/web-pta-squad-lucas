import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";

import { identityQueryOptions } from "@/features/auth/queries/identity-query";
import type { User } from "@/features/auth/types/user";
import { customerCardQueryOptions } from "@/features/customers/queries/customer-card-query";
import { PendingLines } from "@/features/document-triage/components/pending-lines";
import { pendingLinesStateSchema } from "@/features/document-triage/types/triage";
import { LastSyncBadge } from "@/features/erp-sync/components/last-sync-badge";
import { DraftEditor } from "@/features/orders/components/draft-editor";
import { DraftSelector } from "@/features/orders/components/draft-selector";
import type { DraftActor } from "@/features/orders/types/order";

import { getApiClient } from "../api-client";
import { AppShell } from "../layout/app-shell";
import { syncPage } from "../role-access";

export function OrderBuilderRoute({ user }: { user: User }) {
  const queryClient = useQueryClient();
  const apiClient = getApiClient();
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const customerId = searchParams.get("clienteId");
  // The application layer composes the two features: the list of drafts only
  // needs the name and code of the customer, which is optional there.
  const customerCard = useQuery({
    ...customerCardQueryOptions(apiClient, user, customerId ?? ""),
    enabled: Boolean(customerId) && !id,
  });
  // The limit and what is committed come from the customer card, which the
  // draft does not carry. A card that cannot be read leaves the bar with less.
  const useCreditBreakdown = (customerIdOfDraft: string) => {
    const card = useQuery(
      customerCardQueryOptions(apiClient, user, customerIdOfDraft),
    );

    return card.data
      ? {
          limitCents: card.data.credit.limitCents,
          openCents: card.data.credit.openCents,
          overdueCents: card.data.credit.overdueCents,
        }
      : undefined;
  };
  const location = useLocation();
  const navigate = useNavigate();
  // Read once: the list lives only in this visit (design D4).
  const [pendingLines] = useState(
    () => pendingLinesStateSchema.safeParse(location.state).data?.pendingLines,
  );

  useEffect(() => {
    // The browser keeps history.state across a reload, so it is cleared after reading.
    if (location.state !== null && location.state !== undefined) {
      void navigate(
        {
          pathname: location.pathname,
          search: location.search,
          hash: location.hash,
        },
        { replace: true, state: null },
      );
    }
  }, [location, navigate]);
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
    <AppShell
      status={
        <LastSyncBadge apiClient={apiClient} detailsHref={syncPage(user)} />
      }
      user={user}
    >
      <main
        className="mx-auto w-full max-w-5xl min-w-0 px-4 py-8"
        data-surface="tinted"
      >
        {!canBuildOrders ? (
          <p>Você não tem acesso a esta página</p>
        ) : id ? (
          <>
            <PendingLines lines={pendingLines ?? []} />
            <DraftEditor
              actor={actor}
              client={apiClient}
              draftId={id}
              key={`${actorKey}:${id}`}
              onSessionRefused={checkSession}
              useCreditBreakdown={useCreditBreakdown}
            />
          </>
        ) : customerId ? (
          <DraftSelector
            actor={actor}
            client={apiClient}
            customer={
              customerCard.data
                ? {
                    name: customerCard.data.name,
                    erpId: customerCard.data.erpId,
                  }
                : undefined
            }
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
