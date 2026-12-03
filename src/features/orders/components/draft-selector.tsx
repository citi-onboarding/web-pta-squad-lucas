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
import { button, card, failure, muted, title } from "./styles";

type DraftSelectorProps = {
  actor: DraftActor;
  client: ApiClient;
  customerId: string;
  onSessionRefused: () => void;
};

export function DraftSelector({
  actor,
  client,
  customerId,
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
    <div>
      <h1 className={title}>Rascunhos do cliente</h1>

      <button
        className={`${button} mt-4`}
        disabled={creation.isPending}
        onClick={create}
        type="button"
      >
        {creation.isPending ? "Criando novo rascunho…" : "Criar novo rascunho"}
      </button>

      {creation.error ? (
        <div className={`mt-4 ${failure}`} role="alert">
          {isTransient(creation.error) ? (
            <>
              <p>Não foi possível criar o rascunho.</p>
              <p>{getFailureReason(creation.error)}</p>
              <button
                className={`${button} mt-3`}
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
        </div>
      ) : null}

      {!drafts.isFetchedAfterMount && !drafts.isError ? (
        <p className="mt-6" role="status">
          Carregando rascunhos…
        </p>
      ) : null}

      {drafts.isError ? (
        <div className={`mt-6 ${failure}`} role="alert">
          <p>
            {getBlockedReason(drafts.error) ??
              "Não foi possível carregar os rascunhos."}
          </p>
          {isTransient(drafts.error) ? (
            <button
              className={`${button} mt-3`}
              onClick={() => void drafts.refetch()}
              type="button"
            >
              Tentar novamente
            </button>
          ) : null}
        </div>
      ) : null}

      {orders?.length === 0 ? (
        <p className="mt-6">Nenhum rascunho para este cliente.</p>
      ) : null}

      {orders && orders.length > 0 ? (
        <ol className="mt-6 space-y-3">
          {orders.map((draft) => (
            <li key={draft.id}>
              <Link
                className={`${card} flex flex-wrap justify-between gap-2`}
                to={`/pedidos/${draft.id}/editar`}
              >
                <span className="font-medium underline">
                  Pedido {shortId(draft.id)}
                </span>{" "}
                <span>{formatCents(draft.totalCents)}</span>{" "}
                <span className={muted}>
                  Atualizado em {formatUpdatedAt(draft.updatedAt)}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      ) : null}
    </div>
  );
}
