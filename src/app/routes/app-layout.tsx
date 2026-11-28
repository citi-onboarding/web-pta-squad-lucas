import { Outlet } from "react-router-dom";

import { LastSyncBadge } from "@/features/erp-sync/components/last-sync-badge";

export function AppLayout() {
  return (
    <>
      <header className="w-full">
        <LastSyncBadge />
      </header>
      <Outlet />
    </>
  );
}
