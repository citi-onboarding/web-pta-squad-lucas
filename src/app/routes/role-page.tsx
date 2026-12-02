import type { User } from "@/features/auth/types/user";
import { LastSyncBadge } from "@/features/erp-sync/components/last-sync-badge";

import { getApiClient } from "../api-client";

import { rolePages } from "../role-access";
import { ContractsRoute } from "./contracts-route";
import { OverdueCustomersRoute } from "./overdue-customers-route";
import { PlaceholderPage } from "./placeholder-page";
import { RoleMenu } from "./role-menu";
import { SyncRunsRoute } from "./sync-runs-route";
import { UsersRoute } from "./users-route";

export function RolePage({ path, role }: { path: string; role: User["role"] }) {
  const page = rolePages[role].find((entry) => entry.path === path);

  return (
    <>
      <header className="w-full">
        <LastSyncBadge apiClient={getApiClient()} />
      </header>
      <RoleMenu role={role} />
      {page?.path === "/painel" ? (
        <OverdueCustomersRoute />
      ) : page?.path === "/contratos" ? (
        <ContractsRoute />
      ) : page?.path === "/usuarios" ? (
        <UsersRoute />
      ) : page?.path === "/sincronizacao" ? (
        <SyncRunsRoute />
      ) : page ? (
        <PlaceholderPage title={page.title} />
      ) : (
        <main className="mx-auto max-w-2xl px-6 py-10">
          <p>Você não tem acesso a esta página</p>
        </main>
      )}
    </>
  );
}
