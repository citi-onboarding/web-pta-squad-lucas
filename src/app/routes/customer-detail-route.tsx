import { useQueryClient } from "@tanstack/react-query";
import { useParams } from "react-router-dom";

import { identityQueryOptions } from "@/features/auth/queries/identity-query";
import type { User } from "@/features/auth/types/user";
import { CustomerDetailPage } from "@/features/customers/components/customer-detail-page";
import { commonTexts } from "@/features/customers/lib/texts";
import { LastSyncBadge } from "@/features/erp-sync/components/last-sync-badge";

import { getApiClient } from "../api-client";
import { AppShell } from "../layout/app-shell";
import { syncPage } from "../role-access";
import { rolePages } from "../role-access";

export function CustomerDetailRoute({ user }: { user: User }) {
  const queryClient = useQueryClient();
  const apiClient = getApiClient();
  const { id = "" } = useParams();
  // The card is open to whoever has the search in the menu.
  const hasAccess = rolePages[user.role].some(
    ({ path }) => path === "/clientes",
  );

  return (
    <AppShell
      status={
        <LastSyncBadge apiClient={apiClient} detailsHref={syncPage(user)} />
      }
      user={user}
    >
      {hasAccess ? (
        <CustomerDetailPage
          client={apiClient}
          customerId={id}
          // The page guard redirects when the new check finds no session.
          onSessionRefused={() =>
            void queryClient.refetchQueries({
              queryKey: identityQueryOptions(apiClient).queryKey,
            })
          }
          reader={user}
        />
      ) : (
        <main className="mx-auto max-w-5xl px-4 py-10">
          <h1 className="text-2xl font-semibold">{commonTexts.noAccess}</h1>
        </main>
      )}
    </AppShell>
  );
}
