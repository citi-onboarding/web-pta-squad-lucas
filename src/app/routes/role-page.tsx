import type { User } from "@/features/auth/types/user";
import { LastSyncBadge } from "@/features/erp-sync/components/last-sync-badge";

import { getApiClient } from "../api-client";
import { getDemoMode } from "../demo-mode-slot";
import { AppShell } from "../layout/app-shell";
import { rolePages } from "../role-access";
import { ContractsRoute } from "./contracts-route";
import { PlaceholderPage } from "./placeholder-page";
import { SyncRunsRoute } from "./sync-runs-route";
import { UsersRoute } from "./users-route";

// The pages that have a feature. The others are under construction.
const featurePages: Partial<Record<string, () => React.JSX.Element>> = {
  "/contratos": ContractsRoute,
  "/usuarios": UsersRoute,
  "/sincronizacao": SyncRunsRoute,
};

export function RolePage({ path, user }: { path: string; user: User }) {
  const page = rolePages[user.role].find((entry) => entry.path === path);
  const demo = getDemoMode();
  // The demonstration has no API, so it shows no feature and no ERP status.
  const Feature = demo ? undefined : featurePages[path];

  return (
    <AppShell
      banner={
        demo ? <demo.Notice /> : <LastSyncBadge apiClient={getApiClient()} />
      }
      user={user}
    >
      {!page ? (
        <main className="mx-auto max-w-5xl px-4 py-10">
          <h1 className="text-2xl font-semibold">
            Você não tem acesso a esta página
          </h1>
        </main>
      ) : Feature ? (
        <Feature />
      ) : (
        <PlaceholderPage title={page.title} />
      )}
    </AppShell>
  );
}
