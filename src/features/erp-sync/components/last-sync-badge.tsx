import { useQuery } from "@tanstack/react-query";
import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";

import { LineIcon } from "@/shared/components/line-icon";
import type { ApiClient } from "@/shared/lib/api/create-client";

import { formatDateTime } from "../lib/format-date-time";
import { getSyncState } from "../lib/sync-state";
import type { SyncState } from "../lib/sync-state";
import { getSyncStatusMessage } from "../lib/sync-status-message";
import type { SyncStatusView } from "../lib/sync-status-message";
import { useNow } from "../lib/use-now";
import { syncStatusQueryOptions } from "../queries/sync-status-query";
import { SyncCircuit } from "./sync-circuit";
import "./last-sync-badge.css";

// The message always carries the meaning; color only reinforces it.
const TEXT: Record<SyncState, string> = {
  synced: "text-text-secondary",
  running: "text-text-secondary",
  failed: "font-semibold text-danger",
  unknown: "text-text-secondary",
};

function StateIcon({ state }: { state: SyncState }) {
  return (
    <span aria-hidden="true" className="sync-state-icon" data-state={state}>
      <svg viewBox="0 0 24 24">
        {state === "running" ? (
          <path d="M21 12a9 9 0 1 1-6.2-8.6" />
        ) : state === "synced" ? (
          <>
            <circle cx="12" cy="12" r="9" />
            <path d="m8.5 12.5 2.5 2.5 4.5-5" />
          </>
        ) : state === "failed" ? (
          <>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 8v4.5M12 16h.01" />
          </>
        ) : (
          <>
            <circle cx="12" cy="12" r="9" />
            <path d="M8.5 12h7" />
          </>
        )}
      </svg>
    </span>
  );
}

// What the popover says about the state. The ERP is not probed on its own, so
// a failure is described as the result of the last attempt.
function getContext(view: SyncStatusView, state: SyncState, now: number) {
  if (view.kind === "pending") return "Verificando a sincronização…";
  if (view.kind === "unavailable") {
    return "Não foi possível consultar o estado da sincronização agora.";
  }

  if (state === "running") {
    return "Uma sincronização está em andamento. Os dados do portal vêm do ERP.";
  }

  if (state === "failed") {
    return "A última tentativa de sincronizar com o ERP falhou. O portal continua com os dados já sincronizados.";
  }

  if (state === "synced") {
    return view.status.lastSuccessfulSyncAt !== null &&
      now - view.status.lastSuccessfulSyncAt > 24 * 60 * 60 * 1000
      ? "A última sincronização foi há mais de um dia."
      : "Os dados do portal foram sincronizados a partir do ERP.";
  }

  return "Ainda não há sincronização concluída.";
}

type LastSyncBadgeProps = {
  apiClient: ApiClient;
  // The page of the runs, offered only to who may open it.
  detailsHref?: string;
};

export function LastSyncBadge({ apiClient, detailsHref }: LastSyncBadgeProps) {
  const { data, isError } = useQuery(syncStatusQueryOptions(apiClient));
  const now = useNow();
  const panelId = useId();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  // A failed refresh keeps the last good answer on screen.
  const view: SyncStatusView = data
    ? { kind: "ready", status: data }
    : isError
      ? { kind: "unavailable" }
      : { kind: "pending" };
  const state = getSyncState(view);
  const message =
    view.kind === "ready" && view.status.running
      ? "Sincronizando com o ERP…"
      : getSyncStatusMessage(view, now, "header");
  const lastSync =
    view.kind === "ready" ? view.status.lastSuccessfulSyncAt : null;

  // Closes with a click elsewhere or with Escape, returning to the trigger.
  useEffect(() => {
    if (!open) return;

    const outside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    };

    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);

    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <div
      className="relative min-w-0 text-[13px]"
      onBlur={(event) => {
        if (!root.current?.contains(event.relatedTarget as Node | null)) {
          setOpen(false);
        }
      }}
      ref={root}
    >
      <span className="sr-only" role="status">
        {message}
      </span>
      <button
        aria-controls={open ? panelId : undefined}
        aria-expanded={open}
        aria-haspopup="dialog"
        className="sync-trigger hover:bg-surface-hover focus-visible:outline-brand-navy -mx-2 inline-flex items-center gap-2 rounded-md px-2 py-1"
        onClick={() => setOpen((current) => !current)}
        ref={trigger}
        type="button"
      >
        <StateIcon state={state} />
        <span className={TEXT[state]}>{message}</span>
        <svg
          aria-hidden="true"
          className="sync-chevron text-text-muted size-3.5"
          data-open={open}
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2"
          viewBox="0 0 24 24"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      {open ? (
        <section
          aria-label="Conexão com o ERP"
          className="sync-popover bg-surface-card border-border-default absolute top-full right-0 z-30 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-lg border text-sm"
          id={panelId}
          role="dialog"
        >
          <h2 className="bg-surface-institutional flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white">
            <LineIcon name="refreshCw" />
            Conexão com o ERP
          </h2>
          <div className="space-y-4 p-4">
            <SyncCircuit state={state} variant="compact" />
            <dl>
              <dt className="text-text-secondary text-xs">
                Última sincronização bem-sucedida
              </dt>
              <dd className="text-text-primary mt-0.5 font-semibold tabular-nums">
                {lastSync === null ? "Nenhuma ainda" : formatDateTime(lastSync)}
              </dd>
            </dl>
            <p className="text-text-secondary">
              {getContext(view, state, now)}
            </p>
            {state === "failed" ? (
              <p className="text-text-muted text-xs">
                O estado vem do resultado da última execução, não de uma
                verificação do ERP neste momento.
              </p>
            ) : null}
            {detailsHref ? (
              <Link
                className="text-brand-navy hover:bg-surface-hover focus-visible:outline-brand-navy -mx-2 inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium"
                onClick={() => setOpen(false)}
                to={detailsHref}
              >
                Ver execuções
                <svg
                  aria-hidden="true"
                  className="size-3.5"
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  viewBox="0 0 24 24"
                >
                  <path d="m9 6 6 6-6 6" />
                </svg>
              </Link>
            ) : null}
          </div>
        </section>
      ) : null}
    </div>
  );
}
