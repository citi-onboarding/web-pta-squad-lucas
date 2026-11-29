import type { ApiClient } from "@/shared/lib/api/create-client";

import { SyncRunsTable } from "./sync-runs-table";

type SyncRunsScreenProps = {
  apiClient: ApiClient;
  // Lets the application check the session again when the runs are refused.
  onUnauthorized: () => void;
};

export function SyncRunsScreen({
  apiClient,
  onUnauthorized,
}: SyncRunsScreenProps) {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10">
      <h1 className="text-2xl font-semibold">Sincronização com o ERP</h1>
      <SyncRunsTable client={apiClient} onUnauthorized={onUnauthorized} />
    </main>
  );
}
