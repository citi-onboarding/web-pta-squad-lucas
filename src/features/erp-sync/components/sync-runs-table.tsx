import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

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

const columns = ["Início", "Tipo", "Resultado", "Detalhe"] as const;
const gridClassName =
  "md:grid md:grid-cols-[10rem_9rem_12rem_minmax(0,1fr)] md:gap-3";

function Cell({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <span
        aria-hidden="true"
        className="text-xs text-zinc-600 md:hidden dark:text-zinc-400"
      >
        {label}
      </span>
      <div className="[overflow-wrap:anywhere]" role="cell">
        {children}
      </div>
    </>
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

  // Focus follows the state that replaces the previous one.
  useEffect(() => {
    focusTarget.current?.focus();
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
      <div
        className="mt-6"
        ref={(element) => {
          focusTarget.current = element;
        }}
        tabIndex={-1}
      >
        <p role="alert">Não foi possível carregar as execuções.</p>
        <button
          className="mt-3 rounded-md border border-zinc-500 px-4 py-2"
          onClick={() => void refetch()}
          type="button"
        >
          Tentar novamente
        </button>
      </div>
    );
  }

  if (!data) {
    return (
      <p
        className="mt-6"
        ref={(element) => {
          focusTarget.current = element;
        }}
        role="status"
        tabIndex={-1}
      >
        Carregando execuções…
      </p>
    );
  }

  if (data.length === 0) {
    return (
      <p
        className="mt-6"
        ref={(element) => {
          focusTarget.current = element;
        }}
        tabIndex={-1}
      >
        Nenhuma execução registrada.
      </p>
    );
  }

  return (
    <div
      aria-label="Execuções da sincronização com o ERP"
      className="mt-6 text-sm"
      ref={(element) => {
        focusTarget.current = element;
      }}
      role="table"
      tabIndex={-1}
    >
      <div role="rowgroup">
        <div
          className={`sr-only md:not-sr-only md:border-b md:border-zinc-500 md:pb-2 md:font-semibold ${gridClassName}`}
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
            className={`flex flex-col gap-1 border-b border-zinc-300 py-3 md:items-start dark:border-zinc-700 ${gridClassName}`}
            key={run.id}
            role="row"
          >
            <Cell label="Início">{formatDateTime(run.startedAt)}</Cell>
            <Cell label="Tipo">{getKindLabel(run.kind)}</Cell>
            <Cell label="Resultado">{getResultLabel(run.result)}</Cell>
            <Cell label="Detalhe">
              <span>{getCountsLabel(run.recordsRead, run.recordsChanged)}</span>
              {run.errorDetail ? (
                <span className="mt-1 block [overflow-wrap:anywhere] whitespace-pre-wrap text-zinc-600 dark:text-zinc-400">
                  {truncateErrorDetail(run.errorDetail)}
                </span>
              ) : null}
            </Cell>
          </div>
        ))}
      </div>
    </div>
  );
}
