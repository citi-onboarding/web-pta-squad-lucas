import { useEffect, useRef, useState } from "react";

import { LineIcon } from "@/shared/components/line-icon";
import { RequestFailure } from "@/shared/components/request-failure";
import type { ModalDialogControls } from "@/shared/components/modal-dialog";
import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";

import {
  approvalFailureText,
  decisionFailureText,
  isAlreadyDecided,
} from "../lib/finance-texts";
import {
  useFinanceDecisions,
  useFinanceQueue,
} from "../queries/finance-queue-queries";
import type { FinanceQueueEntry } from "../types/finance-queue";
import { ApprovalSend } from "./approval-send";
import { DecisionDialog } from "./decision-dialog";
import type { Decision } from "./decision-dialog";
import { OrderAnalysis } from "./order-analysis";
import { QueueList } from "./queue-list";
import { outlineButton } from "./styles";

type Message = { tone: "success" | "warning" | "error"; text: string };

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
  // The approved order whose send takes the screen, as the seller's does.
  const [sending, setSending] = useState<FinanceQueueEntry | null>(null);
  const [message, setMessage] = useState<Message | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const detail = useRef<HTMLDivElement>(null);
  const pending = approve.isPending || reject.isPending;

  const unauthorized = [queue.error, approve.error, reject.error].some(
    (error) => error instanceof ApiError && error.status === 401,
  );
  useEffect(() => {
    if (unauthorized) {
      onUnauthorized();
    }
  }, [unauthorized, onUnauthorized]);

  const approvalFailed = (retried: boolean) => (error: Error) => {
    setSending(null);
    setMessage({ tone: "error", text: approvalFailureText(error, retried) });
  };

  // Finance already decided: the retry sends the approval again, no dialog.
  function onRetry(order: FinanceQueueEntry) {
    setMessage(null);
    setSending(order);
    approve.mutate(order.id, { onError: approvalFailed(true) });
  }

  // The dialog fades out first; the send screen then follows the request.
  function onApprove(
    order: FinanceQueueEntry,
    close: ModalDialogControls["close"],
  ) {
    close(() => {
      setDecision(null);
      setSending(order);
      approve.mutate(order.id, { onError: approvalFailed(false) });
    });
  }

  // Only a decision taken elsewhere closes the dialog on a failure; any other
  // keeps it, with the reason, for another try.
  function onReject(
    order: FinanceQueueEntry,
    reason: string,
    close: ModalDialogControls["close"],
    release: () => void,
  ) {
    reject.mutate(
      { orderId: order.id, reason },
      {
        onSuccess: () =>
          close(() => {
            setDecision(null);
            setMessage({
              tone: "success",
              text: `Pedido recusado. ${order.seller?.name ?? "O vendedor"} verá o motivo em Meus pedidos.`,
            });
          }),
        onError: (error) => {
          if (!isAlreadyDecided(error)) {
            release();
            return;
          }
          close(() => {
            setDecision(null);
            setMessage({ tone: "error", text: decisionFailureText(error) });
          });
        },
      },
    );
  }

  const rejectFailure =
    reject.error && !isAlreadyDecided(reject.error)
      ? decisionFailureText(reject.error)
      : null;

  if (sending) {
    return (
      <ApprovalSend
        onBack={() => {
          setSending(null);
          approve.reset();
        }}
        onRetry={() => onRetry(sending)}
        order={sending}
        result={approve.isPending ? null : (approve.data ?? null)}
      />
    );
  }

  const orders = queue.data?.orders ?? [];
  // A decided order leaves the queue and the first waiting one takes its place.
  const selected = orders.find((order) => order.id === selectedId) ?? orders[0];

  function select(orderId: string) {
    setSelectedId(orderId);
    // Stacked layout: the detail sits below the queue.
    if (window.matchMedia?.("(max-width: 1023px)")?.matches) {
      detail.current?.scrollIntoView?.({ block: "start" });
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <header>
        <h1 className="text-brand-navy text-3xl font-semibold tracking-tight">
          Fila do financeiro
        </h1>
        <p className="text-text-secondary mt-1 text-sm">
          Pedidos acima do limite de crédito que aguardam a sua decisão.
        </p>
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
          buttonClassName={outlineButton}
          className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
          error={queue.error}
          onRetry={() => void queue.refetch()}
          retrying={queue.isFetching}
          title="Não foi possível carregar a fila do financeiro."
        />
      ) : !selected ? (
        <div className="border-border-default bg-surface-card flex flex-col items-center gap-2 rounded-lg border px-4 py-12 text-center">
          <span className="bg-surface-institutional mb-1 flex size-12 items-center justify-center rounded-full">
            <LineIcon name="fileCheck" size="h-6 w-6" />
          </span>
          <p className="text-text-primary text-base font-semibold">
            Nenhum pedido aguardando o financeiro
          </p>
          <p className="text-text-secondary text-sm">
            Quando um vendedor encaminhar um pedido acima do limite, ele aparece
            aqui para análise.
          </p>
        </div>
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(16rem,22rem)_minmax(0,1fr)]">
          <QueueList
            onSelect={select}
            orders={orders}
            selectedId={selected.id}
          />
          <div className="scroll-mt-4" ref={detail}>
            <OrderAnalysis
              busy={pending}
              onDecide={(kind) => {
                setMessage(null);
                setDecision({ kind, order: selected });
              }}
              onRetry={() => onRetry(selected)}
              order={selected}
            />
          </div>
        </div>
      )}

      {decision ? (
        <DecisionDialog
          decision={decision}
          key={`${decision.kind}:${decision.order.id}`}
          onApprove={(close) => onApprove(decision.order, close)}
          error={rejectFailure}
          onCancel={() => {
            setDecision(null);
            reject.reset();
          }}
          onReject={(reason, close, release) =>
            onReject(decision.order, reason, close, release)
          }
          pending={pending}
        />
      ) : null}
    </div>
  );
}
