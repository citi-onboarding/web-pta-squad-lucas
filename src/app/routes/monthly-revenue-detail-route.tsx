import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { useParams } from "react-router-dom";

import { identityQueryOptions } from "@/features/auth/queries/identity-query";
import type { User } from "@/features/auth/types/user";
import { MonthlyRevenueDetailPage } from "@/features/dashboard/components/monthly-revenue-detail-page";
import { LastSyncBadge } from "@/features/erp-sync/components/last-sync-badge";

import { getApiClient } from "../api-client";
import { AppShell } from "../layout/app-shell";
import { rolePages, syncPage } from "../role-access";

export function MonthlyRevenueDetailRoute({ user }: { user: User }) {
  const queryClient = useQueryClient();
  const apiClient = getApiClient();
  const { month = "" } = useParams();
  const hasAccess = rolePages[user.role].some(({ path }) => path === "/painel");
  const checkIdentity = useCallback(() => {
    void queryClient.refetchQueries({
      queryKey: identityQueryOptions(apiClient).queryKey,
    });
  }, [apiClient, queryClient]);

  return (
    <AppShell
      status={
        <LastSyncBadge apiClient={apiClient} detailsHref={syncPage(user)} />
      }
      user={user}
    >
      {hasAccess ? (
        <MonthlyRevenueDetailPage
          client={apiClient}
          month={month}
          onUnauthorized={checkIdentity}
        />
      ) : (
        <main className="mx-auto max-w-5xl px-4 py-10">
          <h1 className="text-2xl font-semibold">
            Você não tem acesso a esta página
          </h1>
        </main>
      )}
    </AppShell>
  );
}
