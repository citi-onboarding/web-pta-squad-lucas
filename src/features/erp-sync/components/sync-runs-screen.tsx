import { useQuery } from "@tanstack/react-query";

import { LineIcon } from "@/shared/components/line-icon";
import { MetricGroup } from "@/shared/components/metric-group";
import type { Metric } from "@/shared/components/metric-group";
import type { ApiClient } from "@/shared/lib/api/create-client";

import { formatDateTime } from "../lib/format-date-time";
import {
  countProblems,
  formatDuration,
  latestRun,
  shortResult,
} from "../lib/sync-metrics";
import { getKindLabel } from "../lib/sync-run-labels";
import { getSyncState } from "../lib/sync-state";
import type { SyncStatusView } from "../lib/sync-status-message";
import { getSyncStatusMessage } from "../lib/sync-status-message";
import { useNow } from "../lib/use-now";
import { syncRunsQueryOptions } from "../queries/sync-runs-query";
import { syncStatusQueryOptions } from "../queries/sync-status-query";
import { SyncCircuit } from "./sync-circuit";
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
  const status = useQuery(syncStatusQueryOptions(apiClient));
  // The same query as the table: one request, one refresh while running.
  const runs = useQuery(syncRunsQueryOptions(apiClient));
  const now = useNow();
  const view: SyncStatusView = status.data
    ? { kind: "ready", status: status.data }
    : status.isError
      ? { kind: "unavailable" }
      : { kind: "pending" };
  const latest = runs.data ? latestRun(runs.data) : undefined;
  const state = getSyncState(view, latest?.result);
  const lastSync =
    view.kind === "ready" ? view.status.lastSuccessfulSyncAt : null;

  // Only what the backend reports: no next run, no per-entity state.
  const metrics: Metric[] = [
    {
      label: "Última sincronização",
      icon: "clock",
      value: lastSync === null ? "Nenhuma" : formatDateTime(lastSync),
      detail: "Bem-sucedida",
    },
    {
      label: "Estado da execução",
      icon: "refreshCw",
      value: latest ? shortResult(latest.result) : "—",
      detail: latest
        ? `${getKindLabel(latest.kind)} · ${formatDateTime(latest.startedAt)}`
        : "Nenhuma execução registrada",
    },
    {
      label: "Duração",
      icon: "calendarClock",
      value: latest ? (formatDuration(latest) ?? "Em andamento") : "—",
      detail: "Da última execução",
    },
    {
      label: "Registros",
      icon: "package",
      value: latest ? `${latest.recordsRead} lidos` : "—",
      detail: latest
        ? `${latest.recordsChanged} alterados · ${runs.data ? countProblems(runs.data) : 0} execuções com falha ou parciais no histórico`
        : undefined,
      detailTone:
        runs.data && countProblems(runs.data) > 0 ? "negative" : undefined,
    },
  ];

  return (
    <main
      className="mx-auto w-full max-w-5xl flex-1 px-4 py-10"
      data-surface="tinted"
    >
      <h1 className="text-brand-navy text-3xl font-semibold tracking-tight">
        Sincronização com o ERP
      </h1>
      <p className="text-text-secondary mt-1 text-sm">
        Acompanhe a cópia dos dados do ERP para o portal.
      </p>

      <section
        aria-label="Integração com o ERP"
        className="bg-surface-institutional mt-6 rounded-lg px-4 py-6 sm:px-8"
      >
        <div className="mx-auto max-w-xl">
          <SyncCircuit state={state} variant="large" />
        </div>
        <p
          className="mt-4 flex items-center justify-center gap-2 text-center text-sm text-white"
          role="status"
        >
          <LineIcon name="refreshCw" />
          {state === "running"
            ? "Sincronizando com o ERP…"
            : getSyncStatusMessage(view, now, "administration")}
        </p>
        {state === "failed" ? (
          <p className="text-on-navy-muted mt-1 text-center text-xs">
            O estado vem do resultado da última execução, não de uma verificação
            do ERP neste momento.
          </p>
        ) : null}
      </section>

      <MetricGroup className="mt-6" metrics={metrics} />

      <SyncRunsTable client={apiClient} onUnauthorized={onUnauthorized} />
    </main>
  );
}
