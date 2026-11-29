import { Outlet } from "react-router-dom";

import { LastSyncBadge } from "@/features/erp-sync/components/last-sync-badge";

export function AppLayout() {
  return (
    // The pages grow into the space under the badge instead of adding their own
    // full-screen height to it, which would scroll the page by the badge height.
    <div className="flex min-h-screen flex-col">
      <header className="w-full">
        <LastSyncBadge />
      </header>
      <Outlet />
    </div>
  );
}
