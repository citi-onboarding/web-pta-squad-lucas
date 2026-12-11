import type { User } from "@/features/auth/types/user";
import { LastSyncBadge } from "@/features/erp-sync/components/last-sync-badge";

import { getApiClient } from "../api-client";
import { AppShell } from "../layout/app-shell";
import { rolePages, syncPage, tracksOwnOrders } from "../role-access";
import { AgentRunsRoute } from "./agent-runs-route";
import { ChurnRiskRoute } from "./churn-risk-route";
import { ContractsRoute } from "./contracts-route";
import { CustomersRoute } from "./customers-route";
import { DashboardPage } from "./dashboard-page";
import { FinanceQueueRoute } from "./finance-queue-route";
import { HistoricalLoadRoute } from "./historical-load-route";
import { MyOrdersRoute } from "./my-orders-route";
import { PlaceholderPage } from "./placeholder-page";
import { SyncRunsRoute } from "./sync-runs-route";
import { TriageRoute } from "./triage-route";
import { UsersRoute } from "./users-route";

// The pages that have a feature. The others are under construction.
const featurePages: Partial<
  Record<string, (props: { user: User }) => React.JSX.Element>
> = {
  "/clientes": CustomersRoute,
  "/clientes-em-risco": ChurnRiskRoute,
  "/contratos": ContractsRoute,
  "/usuarios": UsersRoute,
  "/carga": HistoricalLoadRoute,
  "/sincronizacao": SyncRunsRoute,
  "/execucoes-do-agente": AgentRunsRoute,
  "/triagem": TriageRoute,
  "/pedidos": MyOrdersRoute,
  "/financeiro/fila": FinanceQueueRoute,
};

export function RolePage({ path, user }: { path: string; user: User }) {
  const page = rolePages[user.role].find((entry) => entry.path === path);
  const Feature =
    path === "/pedidos" && !tracksOwnOrders(user.role)
      ? undefined
      : featurePages[path];
  const isDashboard = Boolean(page) && path === "/painel";

  return (
    <AppShell
      status={
        <LastSyncBadge
          apiClient={getApiClient()}
          detailsHref={syncPage(user)}
        />
      }
      user={user}
    >
      {!page ? (
        <main className="mx-auto max-w-5xl px-4 py-10">
          <h1 className="text-2xl font-semibold">
            Você não tem acesso a esta página
          </h1>
        </main>
      ) : isDashboard ? (
        <DashboardPage
          userName={user.name}
          userRole={user.role}
          viewerId={user.id}
        />
      ) : Feature ? (
        <Feature user={user} />
      ) : (
        <PlaceholderPage title={page.title} />
      )}
    </AppShell>
  );
}
