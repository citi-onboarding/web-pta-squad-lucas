import { useQueryClient } from "@tanstack/react-query";
import { useParams } from "react-router-dom";

import { identityQueryOptions } from "@/features/auth/queries/identity-query";
import type { User } from "@/features/auth/types/user";
import { LastSyncBadge } from "@/features/erp-sync/components/last-sync-badge";
import { OrderDetailPage } from "@/features/orders/components/order-detail-page";
import { failureTexts } from "@/features/orders/lib/tracked-order-texts";

import { getApiClient } from "../api-client";
import { AppShell } from "../layout/app-shell";
import { syncPage, tracksOwnOrders } from "../role-access";

export function MyOrderRoute({ user }: { user: User }) {
  const queryClient = useQueryClient();
  const apiClient = getApiClient();
  const { id = "" } = useParams();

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
        {tracksOwnOrders(user.role) ? (
          <OrderDetailPage
            actor={{ id: user.id, role: user.role }}
            client={apiClient}
            // Another user or order starts from nothing.
            key={`${user.id}:${user.role}:${id}`}
            // The page guard redirects when the new check finds no session.
            onSessionRefused={() =>
              void queryClient.refetchQueries({
                queryKey: identityQueryOptions(apiClient).queryKey,
              })
            }
            orderId={id}
          />
        ) : (
          <h1 className="text-2xl font-semibold">{failureTexts.noAccess}</h1>
        )}
      </main>
    </AppShell>
  );
}
