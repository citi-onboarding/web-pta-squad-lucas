import { useEffect, useId, useState } from "react";

import { LineIcon } from "@/shared/components/line-icon";
import { ModalDialog } from "@/shared/components/modal-dialog";
import { RequestFailure } from "@/shared/components/request-failure";
import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";
import { formatCents } from "@/shared/lib/format-cents";

import {
  approvalText,
  decisionFailureText,
  formatForwardedAt,
} from "../lib/finance-texts";
import {
  useFinanceDecisions,
  useFinanceQueue,
} from "../queries/finance-queue-queries";
import type { FinanceQueueEntry } from "../types/finance-queue";

const MAX_REASON = 500;

const buttonBase =
  "inline-flex min-h-10 items-center justify-center rounded-md px-4 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60";
const primary = `${buttonBase} bg-action text-white hover:bg-action-hover`;
const danger = `${buttonBase} border border-red-300 bg-white text-red-800 hover:bg-red-50`;
const outline = `${buttonBase} border border-border-default bg-surface-card text-brand-navy hover:bg-surface-hover`;

type Decision = { kind: "approve" | "reject"; order: FinanceQueueEntry };
type Message = { tone: "success" | "warning" | "error"; text: string };

function amount(cents: number | null) {
  return cents === null ? "indisponível" : formatCents(cents);
}

function QueueEntry({
  order,
  busy,
  onDecide,
}: {
  order: FinanceQueueEntry;
  busy: boolean;
  onDecide: (kind: Decision["kind"]) => void;
}) {
  const titleId = useId();

  return (
    <article
      aria-labelledby={titleId}
      className="border-border-default bg-surface-card rounded-lg border p-4"
    >
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold break-words" id={titleId}>
          {order.customer.name}
        </h2>
        <span className="text-text-secondary font-mono text-sm tabular-nums">
          {order.customer.erpId}
        </span>
      </header>
      <p className="text-text-secondary text-sm">
        {order.seller ? `Vendedor: ${order.seller.name}` : "Sem vendedor"}
      </p>
      <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-text-secondary">Total</dt>
          <dd className="font-semibold tabular-nums">
            {formatCents(order.totalCents)}
          </dd>
        </div>
        <div>
          <dt className="text-text-secondary">Limite disponível</dt>
          <dd className="font-semibold tabular-nums">
            {amount(order.availableCreditCents)}
          </dd>
        </div>
        <div>
          <dt className="text-text-secondary">Excedente</dt>
          <dd className="text-danger font-semibold tabular-nums">
            {amount(order.excessCents)}
          </dd>
        </div>
      </dl>
      <p className="text-text-secondary mt-1 text-xs">
        Valores registrados no bloqueio do envio.
      </p>
      <div className="mt-3 text-sm">
        <p className="text-text-secondary">Justificativa</p>
        <p className="break-words whitespace-pre-line">
          {order.justification ?? "Sem justificativa"}
        </p>
      </div>
      {order.forwardedAt ? (
        <p className="text-text-secondary mt-2 text-xs">
          Encaminhado por {order.forwardedBy?.name ?? "usuário removido"} em{" "}
          {formatForwardedAt(order.forwardedAt)}
        </p>
      ) : null}
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          className={primary}
          disabled={busy}
          onClick={() => onDecide("approve")}
          type="button"
        >
          Aprovar
        </button>
        <button
          className={danger}
          disabled={busy}
          onClick={() => onDecide("reject")}
          type="button"
        >
          Recusar
        </button>
      </div>
    </article>
  );
}

function DecisionDialog({
  decision,
  pending,
  onCancel,
  onApprove,
  onReject,
}: {
  decision: Decision;
  pending: boolean;
  onCancel: () => void;
  onApprove: () => void;
  onReject: (reason: string) => void;
}) {
  const [reason, setReason] = useState("");
  const fieldId = useId();
  const trimmed = reason.trim();
  const { order } = decision;

  if (decision.kind === "approve") {
    return (
      <ModalDialog
        footer={
          <>
            <button className={outline} onClick={onCancel} type="button">
              Cancelar
            </button>
            <button
              className={primary}
              disabled={pending}
              onClick={onApprove}
              type="button"
            >
              {pending ? "Aprovando…" : "Aprovar e enviar ao ERP"}
            </button>
          </>
        }
        icon="fileCheck"
        onClose={onCancel}
        title={`Aprovar o pedido de ${order.customer.name}?`}
      >
        <p className="text-sm">
          O pedido de {formatCents(order.totalCents)} passa do limite em{" "}
          {amount(order.excessCents)} e será enviado ao ERP agora.
        </p>
      </ModalDialog>
    );
  }

  return (
    <ModalDialog
      footer={
        <>
          <button className={outline} onClick={onCancel} type="button">
            Cancelar
          </button>
          <button
            className={danger}
            disabled={pending || trimmed.length === 0}
            onClick={() => onReject(trimmed)}
            type="button"
          >
            {pending ? "Recusando…" : "Recusar pedido"}
          </button>
        </>
      }
      icon="fileX"
      onClose={onCancel}
      title={`Recusar o pedido de ${order.customer.name}?`}
    >
      <label className="block text-sm font-medium" htmlFor={fieldId}>
        Motivo da recusa
      </label>
      <textarea
        className="border-border-default mt-1 w-full rounded-md border p-2 text-sm"
        id={fieldId}
        maxLength={MAX_REASON}
        onChange={(event) => setReason(event.target.value)}
        rows={4}
        value={reason}
      />
      <p className="text-text-secondary mt-1 text-xs">
        O vendedor verá este motivo em Meus pedidos.
      </p>
    </ModalDialog>
  );
}

const messageTones = {
  success: "border-green-200 bg-green-50 text-green-900",
  warning: "border-amber-200 bg-amber-50 text-amber-900",
  error: "border-red-200 bg-red-50 text-red-900",
} as const;

export function FinanceQueuePage({
  client,
  viewerId,
  onUnauthorized,
}: {
  client: ApiClient;
  viewerId: string;
  onUnauthorized: () => void;
}) {
  const queue = useFinanceQueue(client, viewerId);
  const { approve, reject } = useFinanceDecisions(client, viewerId);
  const [decision, setDecision] = useState<Decision | null>(null);
  const [message, setMessage] = useState<Message | null>(null);
  const pending = approve.isPending || reject.isPending;

  const unauthorized = [queue.error, approve.error, reject.error].some(
    (error) => error instanceof ApiError && error.status === 401,
  );
  useEffect(() => {
    if (unauthorized) {
      onUnauthorized();
    }
  }, [unauthorized, onUnauthorized]);

  function fail(error: Error) {
    setDecision(null);
    setMessage({ tone: "error", text: decisionFailureText(error) });
  }

  function onApprove(order: FinanceQueueEntry) {
    approve.mutate(order.id, {
      onSuccess: (result) => {
        setDecision(null);
        setMessage({
          tone: result.status === "SENT_TO_ERP" ? "success" : "warning",
          text: approvalText(result),
        });
      },
      onError: fail,
    });
  }

  function onReject(order: FinanceQueueEntry, reason: string) {
    reject.mutate(
      { orderId: order.id, reason },
      {
        onSuccess: () => {
          setDecision(null);
          setMessage({
            tone: "success",
            text: `Pedido recusado. ${order.customer.name} verá o motivo em Meus pedidos.`,
          });
        },
        onError: fail,
      },
    );
  }

  const orders = queue.data?.orders ?? [];

  return (
    <div className="flex flex-col gap-4">
      <header className="bg-surface-institutional flex items-start gap-3 rounded-lg px-5 py-4">
        <span className="mt-1">
          <LineIcon name="wallet" size="h-6 w-6" />
        </span>
        <div>
          <h1 className="text-2xl leading-8 font-semibold tracking-tight text-white">
            Fila do financeiro
          </h1>
          <p className="text-on-navy-muted mt-1 text-sm">
            Pedidos acima do limite de crédito que aguardam a sua decisão.
          </p>
        </div>
      </header>

      <div aria-live="polite" role="status">
        {message ? (
          <p
            className={`rounded-md border px-4 py-3 text-sm ${messageTones[message.tone]}`}
          >
            {message.text}
          </p>
        ) : null}
      </div>

      {queue.isPending ? (
        <p className="text-text-secondary text-sm" role="status">
          Carregando a fila…
        </p>
      ) : queue.error && !queue.data ? (
        <RequestFailure
          buttonClassName={outline}
          className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
          error={queue.error}
          onRetry={() => void queue.refetch()}
          retrying={queue.isFetching}
          title="Não foi possível carregar a fila do financeiro."
        />
      ) : orders.length === 0 ? (
        <p className="border-border-default bg-surface-card rounded-lg border px-4 py-6 text-center text-sm">
          Nenhum pedido aguardando o financeiro
        </p>
      ) : (
        <div className="flex flex-col gap-3">
          {orders.map((order) => (
            <QueueEntry
              busy={pending}
              key={order.id}
              onDecide={(kind) => {
                setMessage(null);
                setDecision({ kind, order });
              }}
              order={order}
            />
          ))}
        </div>
      )}

      {decision ? (
        <DecisionDialog
          decision={decision}
          key={`${decision.kind}:${decision.order.id}`}
          onApprove={() => onApprove(decision.order)}
          onCancel={() => setDecision(null)}
          onReject={(reason) => onReject(decision.order, reason)}
          pending={pending}
        />
      ) : null}
    </div>
  );
}
