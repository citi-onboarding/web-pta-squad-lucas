import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

import { SectionHeader } from "@/shared/components/section-header";
import { ApiError } from "@/shared/lib/api/errors";
import type { ApiClient } from "@/shared/lib/api/create-client";

import { formatDateTime } from "../lib/format-date-time";
import {
  getCountsLabel,
  getKindLabel,
  getResultLabel,
  truncateErrorDetail,
} from "../lib/sync-run-labels";
import { syncRunsQueryOptions } from "../queries/sync-runs-query";
import type { SyncRun } from "../types/sync-run";

// The label carries the meaning; the dot only repeats it.
function resultDot(result: SyncRun["result"]) {
  if (result === null) return "bg-brand-amber";
  if (result === "SUCCESS") return "bg-status-active";
  if (result === "PARTIAL") return "bg-brand-amber";

  return "bg-status-blocked";
}

const columns = ["Início", "Tipo", "Resultado", "Detalhe"] as const;
const gridClassName =
  "md:grid md:grid-cols-[10rem_9rem_12rem_minmax(0,1fr)] md:gap-3";

function Cell({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <span aria-hidden="true" className="text-text-muted text-xs md:hidden">
        {label}
      </span>
      <div className="[overflow-wrap:anywhere]" role="cell">
        {children}
      </div>
    </>
  );
}

// The history sits in the same framed section as the rest of the portal.
function Panel({ children }: { children: ReactNode }) {
  return (
    <section
      aria-labelledby="sync-runs-title"
      className="border-border-default bg-surface-card mt-6 overflow-hidden rounded-lg border"
    >
      <SectionHeader
        icon="clock"
        title="Histórico de execuções"
        titleId="sync-runs-title"
      />
      {children}
    </section>
  );
}

type SyncRunsTableProps = {
  client: ApiClient;
  onUnauthorized: () => void;
};

export function SyncRunsTable({ client, onUnauthorized }: SyncRunsTableProps) {
  const { data, error, isError, refetch } = useQuery(
    syncRunsQueryOptions(client),
  );
  const unauthorized = error instanceof ApiError && error.status === 401;
  const focusTarget = useRef<HTMLElement | null>(null);
  const view = unauthorized
    ? "unauthorized"
    : isError
      ? "error"
      : !data
        ? "loading"
        : data.length === 0
          ? "empty"
          : "table";

  // Keep the state available to keyboard users without scrolling past the menu.
  useEffect(() => {
    focusTarget.current?.focus({ preventScroll: true });
  }, [view]);

  useEffect(() => {
    if (unauthorized) {
      onUnauthorized();
    }
    // Reported once per failure, whatever the identity of the callback.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unauthorized]);

  if (unauthorized) {
    return null;
  }

  if (isError) {
    return (
      <Panel>
        <div
          className="p-4"
          ref={(element) => {
            focusTarget.current = element;
          }}
          tabIndex={-1}
        >
          <p role="alert">Não foi possível carregar as execuções.</p>
          <button
            className="border-border-default hover:bg-surface-hover text-text-primary mt-3 rounded-md border px-4 py-2 text-sm font-medium"
            onClick={() => void refetch()}
            type="button"
          >
            Tentar novamente
          </button>
        </div>
      </Panel>
    );
  }

  if (!data) {
    return (
      <Panel>
        <p
          className="text-text-secondary p-4"
          ref={(element) => {
            focusTarget.current = element;
          }}
          role="status"
          tabIndex={-1}
        >
          Carregando execuções…
        </p>
      </Panel>
    );
  }

  if (data.length === 0) {
    return (
      <Panel>
        <p
          className="text-text-secondary p-4"
          ref={(element) => {
            focusTarget.current = element;
          }}
          tabIndex={-1}
        >
          Nenhuma execução registrada.
        </p>
      </Panel>
    );
  }

  return (
    <Panel>
      <div
        aria-label="Execuções da sincronização com o ERP"
        className="text-sm"
        ref={(element) => {
          focusTarget.current = element;
        }}
        role="table"
        tabIndex={-1}
      >
        <div role="rowgroup">
          <div
            className={`md:bg-surface-table-head md:text-text-secondary md:border-border-default sr-only md:not-sr-only md:border-b md:px-4 md:py-2.5 md:text-xs md:font-semibold ${gridClassName}`}
            role="row"
          >
            {columns.map((column) => (
              <div key={column} role="columnheader">
                {column}
              </div>
            ))}
          </div>
        </div>
        <div role="rowgroup">
          {data.map((run) => (
            <div
              className={`border-border-default hover:bg-surface-hover flex flex-col gap-1 border-b px-4 py-3 transition-colors last:border-b-0 motion-reduce:transition-none md:items-start ${gridClassName}`}
              key={run.id}
              role="row"
            >
              <Cell label="Início">{formatDateTime(run.startedAt)}</Cell>
              <Cell label="Tipo">{getKindLabel(run.kind)}</Cell>
              <Cell label="Resultado">
                <span className="inline-flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className={`size-2 shrink-0 rounded-full ${resultDot(run.result)}`}
                  />
                  {getResultLabel(run.result)}
                </span>
              </Cell>
              <Cell label="Detalhe">
                <span>
                  {getCountsLabel(run.recordsRead, run.recordsChanged)}
                </span>
                {run.errorDetail ? (
                  <span className="text-text-secondary mt-1 block [overflow-wrap:anywhere] whitespace-pre-wrap">
                    {truncateErrorDetail(run.errorDetail)}
                  </span>
                ) : null}
              </Cell>
            </div>
          ))}
        </div>
      </div>
    </Panel>
  );
}
