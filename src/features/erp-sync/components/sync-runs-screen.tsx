import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { SYNC_RUNS_QUERY_KEY } from "../queries/sync-runs-query";
import { AdminTokenForm } from "./admin-token-form";
import { SyncRunsTable } from "./sync-runs-table";

type SyncRunsScreenProps = {
  // Null while the administrator has not provided a token.
  client: ApiClient | null;
  tokenRejected: boolean;
  onSubmitToken: (token: string) => void;
  onTokenRejected: () => void;
};

export function SyncRunsScreen({
  client,
  tokenRejected,
  onSubmitToken,
  onTokenRejected,
}: SyncRunsScreenProps) {
  const queryClient = useQueryClient();

  // Rows fetched with one token must never be shown under another.
  const forgetRuns = useCallback(
    () => queryClient.removeQueries({ queryKey: SYNC_RUNS_QUERY_KEY }),
    [queryClient],
  );

  const handleSubmit = (token: string) => {
    forgetRuns();
    onSubmitToken(token);
  };

  const handleRejected = useCallback(() => {
    forgetRuns();
    onTokenRejected();
  }, [forgetRuns, onTokenRejected]);

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-10 sm:px-10">
      <h1 className="text-3xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
        Sincronização com o ERP
      </h1>
      {client ? (
        <SyncRunsTable client={client} onTokenRejected={handleRejected} />
      ) : (
        <AdminTokenForm onSubmit={handleSubmit} rejected={tokenRejected} />
      )}
    </main>
  );
}
