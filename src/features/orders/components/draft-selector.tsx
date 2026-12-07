import { useMutation, useQuery } from "@tanstack/react-query";
import { useRef } from "react";
import { Link, useNavigate } from "react-router-dom";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";
import { getFailureReason } from "@/shared/lib/get-failure-reason";

import { createDraft } from "../api/order-endpoints";
import { getBlockedReason, isTransient } from "../lib/failures";
import { formatCents, formatUpdatedAt, shortId } from "../lib/format";
import { useReportSessionRefusal } from "../lib/use-report-session-refusal";
import { draftsQueryOptions } from "../queries/order-queries";
import type { DraftActor } from "../types/order";
import { SectionHeader } from "@/shared/components/section-header";

import { BackLink } from "./back-link";
import { Notice, Spinner } from "./notice";
import { PlusIcon } from "./plus-icon";
import {
  cell,
  head,
  outlineButton,
  panel,
  primaryButton,
  title,
} from "./styles";

type DraftSelectorProps = {
  actor: DraftActor;
  client: ApiClient;
  customerId: string;
  // Name and code, read by the application layer from the customer card.
  customer?: { name: string; erpId: string };
  onSessionRefused: () => void;
};

export function DraftSelector({
  actor,
  client,
  customerId,
  customer,
  onSessionRefused,
}: DraftSelectorProps) {
  const navigate = useNavigate();
  const drafts = useQuery(draftsQueryOptions(client, actor, customerId));
  const creation = useMutation({
    mutationFn: (draftId: string) =>
      createDraft(client, { draftId, customerId }),
    networkMode: "always",
  });
  const accessFailure =
    creation.error instanceof ApiError &&
    [401, 403, 404].includes(creation.error.status);
  const orders =
    drafts.isSuccess && drafts.isFetchedAfterMount && !accessFailure
      ? drafts.data.orders
      : undefined;
  // The ID of the current creation action, kept while it can be retried.
  const attemptId = useRef<string | null>(null);
  const inFlight = useRef(false);

  useReportSessionRefusal(drafts.error, onSessionRefused);
  useReportSessionRefusal(creation.error, onSessionRefused);

  function create() {
    if (inFlight.current) {
      return;
    }

    inFlight.current = true;
    attemptId.current ??= crypto.randomUUID();
    creation.mutate(attemptId.current, {
      onSuccess: ({ id }) => {
        attemptId.current = null;
        void navigate(`/pedidos/${id}/editar`);
      },
      onError: (error) => {
        if (!isTransient(error)) {
          attemptId.current = null;
        }
      },
      onSettled: () => {
        inFlight.current = false;
      },
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <BackLink to={`/clientes/${encodeURIComponent(customerId)}`}>
        Ficha do cliente
      </BackLink>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className={title}>Rascunhos do cliente</h1>
          {customer ? (
            <p className="text-text-secondary mt-1 text-sm break-words">
              {customer.name} ·{" "}
              <span className="font-mono tabular-nums">{customer.erpId}</span>
            </p>
          ) : null}
        </div>
        <button
          aria-disabled={creation.isPending || undefined}
          className={primaryButton}
          onClick={creation.isPending ? undefined : create}
          type="button"
        >
          {creation.isPending ? <Spinner /> : <PlusIcon />}
          {creation.isPending ? "Criando novo rascunho…" : "Novo pedido"}
        </button>
      </div>

      {creation.error ? (
        <Notice tone="error">
          {isTransient(creation.error) ? (
            <>
              <p className="font-semibold">
                Não foi possível criar o rascunho.
              </p>
              <p>{getFailureReason(creation.error)}</p>
              <button
                className={`${outlineButton} mt-2`}
                onClick={create}
                type="button"
              >
                Tentar novamente
              </button>
            </>
          ) : (
            <p>
              {getBlockedReason(creation.error) ??
                "O servidor recusou a criação deste rascunho."}
            </p>
          )}
        </Notice>
      ) : null}

      <section aria-labelledby="drafts-title" className={panel}>
        <SectionHeader
          aside={
            orders && orders.length > 0
              ? orders.length === 1
                ? "1 rascunho"
                : `${orders.length} rascunhos`
              : undefined
          }
          icon="fileText"
          title="Pedidos em montagem"
          titleId="drafts-title"
        />

        {!drafts.isFetchedAfterMount && !drafts.isError ? (
          <>
            <p className="sr-only" role="status">
              Carregando rascunhos…
            </p>
            <div
              aria-hidden="true"
              className="animate-pulse motion-reduce:animate-none"
            >
              {[0, 1, 2].map((row) => (
                <div
                  className="border-border-default flex h-[53px] items-center justify-between border-b px-4 last:border-b-0"
                  key={row}
                >
                  <div className="bg-surface-track h-4 w-32 rounded" />
                  <div className="bg-surface-track h-4 w-20 rounded" />
                  <div className="bg-surface-track h-4 w-28 rounded" />
                </div>
              ))}
            </div>
          </>
        ) : null}

        {drafts.isError ? (
          <div className="p-4">
            <Notice tone="error">
              <p>
                {getBlockedReason(drafts.error) ??
                  "Não foi possível carregar os rascunhos."}
              </p>
              {isTransient(drafts.error) ? (
                <button
                  className={`${outlineButton} mt-2`}
                  onClick={() => void drafts.refetch()}
                  type="button"
                >
                  Tentar novamente
                </button>
              ) : null}
            </Notice>
          </div>
        ) : null}

        {orders?.length === 0 ? (
          <div className="px-4 py-10 text-center">
            <p className="text-text-primary text-sm font-semibold">
              Nenhum rascunho para este cliente.
            </p>
            <p className="text-text-muted mt-1 text-sm">
              Use “Novo pedido” para começar a montar um pedido.
            </p>
          </div>
        ) : null}

        {orders && orders.length > 0 ? (
          <div className="animate-results-in relative overflow-x-auto motion-reduce:animate-none">
            <table className="w-full min-w-lg text-left text-sm">
              <caption className="sr-only">Rascunhos do cliente</caption>
              <thead className="border-border-default bg-surface-table-head text-text-secondary border-b text-xs">
                <tr>
                  <th className={head} scope="col">
                    Pedido
                  </th>
                  <th className={`${head} text-right`} scope="col">
                    Total
                  </th>
                  <th className={head} scope="col">
                    Atualizado em
                  </th>
                  <th className="w-10" scope="col">
                    <span className="sr-only">Retomar</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {orders.map((draft) => {
                  const to = `/pedidos/${draft.id}/editar`;

                  return (
                    <tr
                      className="border-border-default hover:bg-surface-hover group cursor-pointer border-b transition-colors last:border-b-0 motion-reduce:transition-none"
                      key={draft.id}
                      onClick={(event) => {
                        if (!(event.target as HTMLElement).closest("a")) {
                          void navigate(to);
                        }
                      }}
                    >
                      <td className={cell}>
                        <Link
                          className="focus-visible:outline-brand-navy rounded font-medium focus-visible:outline-2 focus-visible:outline-offset-2"
                          to={to}
                        >
                          Pedido{" "}
                          <span className="font-mono tabular-nums">
                            {shortId(draft.id)}
                          </span>
                        </Link>
                      </td>
                      <td
                        className={`${cell} text-right font-semibold tabular-nums`}
                      >
                        {formatCents(draft.totalCents)}
                      </td>
                      <td
                        className={`${cell} text-text-secondary tabular-nums`}
                      >
                        {formatUpdatedAt(draft.updatedAt)}
                      </td>
                      <td className="pr-3 text-right">
                        <svg
                          aria-hidden="true"
                          className="text-text-muted group-hover:text-brand-navy inline h-4 w-4 transition-[transform,color] group-hover:translate-x-0.5 motion-reduce:transition-none"
                          fill="none"
                          stroke="currentColor"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="1.75"
                          viewBox="0 0 24 24"
                        >
                          <path d="m9 6 6 6-6 6" />
                        </svg>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>
    </div>
  );
}
