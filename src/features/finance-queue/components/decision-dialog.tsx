import { useId, useRef, useState } from "react";

import { LineIcon } from "@/shared/components/line-icon";
import { ModalDialog } from "@/shared/components/modal-dialog";
import type { ModalDialogControls } from "@/shared/components/modal-dialog";
import { formatCents } from "@/shared/lib/format-cents";

import type { FinanceQueueEntry } from "../types/finance-queue";
import { amount, outlineButton, primaryButton } from "./styles";

const MAX_REASON = 500;

export type Decision = {
  kind: "approve" | "reject";
  order: FinanceQueueEntry;
};

const reasonInput =
  "border-border-default text-text-primary bg-surface-card placeholder:text-text-secondary focus-visible:border-focus focus-visible:ring-focus/15 mt-2 block min-h-32 w-full resize-y rounded-md border px-3 py-2 text-sm leading-relaxed transition-[border-color,box-shadow] focus-visible:ring-3 focus-visible:outline-none motion-reduce:transition-none";

const rejectButton =
  "inline-flex min-h-10 min-w-40 items-center justify-center rounded-md border border-transparent bg-[#b42318] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#912018] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy motion-reduce:transition-none disabled:cursor-not-allowed disabled:bg-border-default disabled:text-text-secondary";

// Only what confirms the decision; the analysis panel has the rest.
function DecisionSummary({ order }: { order: FinanceQueueEntry }) {
  return (
    <div>
      <p className="text-brand-navy text-lg font-semibold break-words">
        {order.customer.name}
      </p>
      <p className="text-text-secondary text-sm">
        {order.customer.erpId}
        {" · "}
        {order.seller ? `Vendedor: ${order.seller.name}` : "Sem vendedor"}
      </p>
      <dl className="border-border-default bg-surface-table-head divide-border-default mt-3 grid grid-cols-2 divide-x rounded-lg border py-3">
        <div className="px-4">
          <dt className="text-text-secondary text-xs">Valor total do pedido</dt>
          <dd className="text-brand-navy mt-0.5 text-lg font-semibold tabular-nums">
            {formatCents(order.totalCents)}
          </dd>
        </div>
        <div className="px-4">
          <dt className="text-text-secondary text-xs">Excedente de crédito</dt>
          <dd className="text-danger mt-0.5 text-lg font-semibold tabular-nums">
            {amount(order.excessCents)}
          </dd>
        </div>
      </dl>
    </div>
  );
}

export function DecisionDialog({
  decision,
  error,
  pending,
  onCancel,
  onApprove,
  onReject,
}: {
  decision: Decision;
  // Why the last rejection failed, while the dialog stays for another try.
  error: string | null;
  pending: boolean;
  onCancel: () => void;
  // Each decision closes the dialog through its exit, with `close`. A failed
  // rejection that stays open calls `release` to accept another try.
  onApprove: (close: ModalDialogControls["close"]) => void;
  onReject: (
    reason: string,
    close: ModalDialogControls["close"],
    release: () => void,
  ) => void;
}) {
  const [reason, setReason] = useState("");
  // The pending state renders a moment after the request leaves; this holds a
  // repeated click in between, until the request is answered.
  const sent = useRef(false);
  const fieldId = useId();
  const hintId = useId();
  const trimmed = reason.trim();
  const { order } = decision;

  const approving = decision.kind === "approve";

  return (
    <ModalDialog
      animateExit
      dismissible={!pending}
      footer={({ close, closing }) => (
        <>
          <button
            className={outlineButton}
            disabled={closing || pending}
            onClick={() => close()}
            type="button"
          >
            Cancelar
          </button>
          {approving ? (
            <button
              className={`${primaryButton} gap-2`}
              disabled={pending || closing}
              onClick={() => onApprove(close)}
              type="button"
            >
              <LineIcon name="check" />
              Aprovar e enviar ao ERP
            </button>
          ) : (
            <button
              className={rejectButton}
              disabled={pending || closing || trimmed.length === 0}
              onClick={() => {
                if (sent.current) return;
                sent.current = true;
                onReject(trimmed, close, () => {
                  sent.current = false;
                });
              }}
              type="button"
            >
              {pending ? "Recusando…" : "Recusar pedido"}
            </button>
          )}
        </>
      )}
      icon={approving ? "fileCheck" : "fileX"}
      onClose={onCancel}
      shortRise
      size="wide"
      title={approving ? "Aprovar pedido" : "Recusar pedido"}
    >
      <DecisionSummary order={order} />
      {approving ? (
        <p className="text-text-primary mt-4 flex gap-2.5 text-sm">
          <span className="mt-0.5">
            <LineIcon name="triangleAlert" />
          </span>
          Ao aprovar, você autoriza o pedido acima do crédito disponível. Ele
          será encaminhado ao ERP.
        </p>
      ) : (
        <>
          <label
            className="text-text-primary mt-5 block text-sm font-semibold"
            htmlFor={fieldId}
          >
            Motivo da recusa
          </label>
          <p className="text-text-secondary mt-0.5 text-xs" id={hintId}>
            O vendedor poderá consultar este motivo em Meus pedidos.
          </p>
          <textarea
            aria-describedby={hintId}
            className={reasonInput}
            id={fieldId}
            maxLength={MAX_REASON}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Informe o motivo da recusa e, se possível, oriente o vendedor sobre como prosseguir."
            required
            rows={5}
            value={reason}
          />
          <p className="text-text-secondary mt-1.5 text-right text-xs tabular-nums">
            {reason.length}/{MAX_REASON} caracteres
          </p>
          {error ? (
            <p
              className="mt-3 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
              role="alert"
            >
              {error}
            </p>
          ) : null}
        </>
      )}
    </ModalDialog>
  );
}
