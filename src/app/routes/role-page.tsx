import type { User } from "@/features/auth/types/user";
import { LastSyncBadge } from "@/features/erp-sync/components/last-sync-badge";

import { getApiClient } from "../api-client";
import { AppShell } from "../layout/app-shell";
import { rolePages } from "../role-access";
import { ContractsRoute } from "./contracts-route";
import { CustomersRoute } from "./customers-route";
import { OverdueCustomersRoute } from "./overdue-customers-route";
import { PlaceholderPage } from "./placeholder-page";
import { SyncRunsRoute } from "./sync-runs-route";
import { TriageRoute } from "./triage-route";
import { UsersRoute } from "./users-route";

// The pages that have a feature. The others are under construction.
const featurePages: Partial<
  Record<string, (props: { user: User }) => React.JSX.Element>
> = {
  "/clientes": CustomersRoute,
  "/contratos": ContractsRoute,
  "/usuarios": UsersRoute,
  "/sincronizacao": SyncRunsRoute,
  "/triagem": TriageRoute,
};

export function RolePage({ path, user }: { path: string; user: User }) {
  const page = rolePages[user.role].find((entry) => entry.path === path);
  const Feature = featurePages[path];
  const isDashboard = Boolean(page) && path === "/painel";

  return (
    <AppShell
      banner={isDashboard ? null : <LastSyncBadge apiClient={getApiClient()} />}
      user={user}
    >
      {!page ? (
        <main className="mx-auto max-w-5xl px-4 py-10">
          <h1 className="text-2xl font-semibold">
            Você não tem acesso a esta página
          </h1>
        </main>
      ) : isDashboard ? (
        <OverdueCustomersRoute userName={user.name} />
      ) : Feature ? (
        <Feature user={user} />
      ) : (
        <PlaceholderPage title={page.title} />
      )}
    </AppShell>
  );
}
