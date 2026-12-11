import { useId, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import { LineIcon } from "@/shared/components/line-icon";
import { ModalDialog } from "@/shared/components/modal-dialog";
import type { ModalDialogControls } from "@/shared/components/modal-dialog";
import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";

import { getRefusal, isNotForwardable, isTransient } from "../lib/failures";
import { formatCents } from "../lib/format";
import type { JudgedAmounts } from "../lib/judged-amounts";
import { useReportSessionRefusal } from "../lib/use-report-session-refusal";
import { useForwardToFinance } from "../queries/use-forward-to-finance";
import type { DraftActor, Draft } from "../types/order";
import type { PriceChange } from "../types/submission";
import { Notice } from "./notice";
import { outlineButton } from "./styles";

const MAX_JUSTIFICATION = 500;

function forwardFailureText(error: Error) {
  const code = getRefusal(error)?.code;

  if (code === "order-draft-changed") {
    return "O rascunho mudou. Revise os itens antes de encaminhar.";
  }
  if (code === "order-price-changed") {
    return "Os preços mudaram no ERP. Revise os novos preços antes de encaminhar.";
  }
  if (isNotForwardable(error)) {
    return "Este pedido não pode mais ser encaminhado ao financeiro.";
  }
  if (error instanceof ApiError && error.status === 503) {
    return "Não foi possível consultar o crédito atual no ERP. Tente de novo em instantes.";
  }
  // The request may or may not have reached the server.
  if (isTransient(error)) {
    return "Não foi possível confirmar o encaminhamento. Tente de novo.";
  }
  return "Não foi possível encaminhar o pedido ao financeiro. Tente de novo.";
}

type ForwardToFinanceProps = {
  client: ApiClient;
  actor: DraftActor;
  items: Draft["items"];
  // New ERP prices the forward confirms, when the draft waits for them.
  priceChange: PriceChange | null;
  onSessionRefused: () => void;
  // Called when a request leaves, so the editor can follow the order if it
  // stops being a draft.
  onAttempt: () => void;
  orderId: string;
  draftRevision: string;
  customer: { erpId: string; name: string };
  // The block finance will weigh, shown beside the justification.
  judged: JudgedAmounts;
};

const justificationInput =
  "border-border-default text-text-primary bg-surface-card placeholder:text-text-secondary focus-visible:border-focus focus-visible:ring-focus/15 mt-2 block min-h-32 w-full resize-y rounded-md border px-3 py-2 text-sm leading-relaxed transition-[border-color,box-shadow] focus-visible:ring-3 focus-visible:outline-none motion-reduce:transition-none";

// A fixed minimum width keeps the button still while it processes.
const forwardButton =
  "bg-action hover:bg-action-hover inline-flex min-h-10 min-w-60 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy motion-reduce:transition-none disabled:cursor-not-allowed disabled:bg-border-default disabled:text-text-secondary disabled:[&>svg]:text-text-secondary";

function JudgedSummary({
  customer,
  judged,
}: Pick<ForwardToFinanceProps, "customer" | "judged">) {
  return (
    <div>
      <p className="text-brand-navy text-lg font-semibold break-words">
        {customer.name}
      </p>
      <p className="text-text-secondary text-sm">Código {customer.erpId}</p>
      <dl className="border-border-default bg-surface-table-head divide-border-default mt-3 grid grid-cols-2 divide-x rounded-lg border py-3">
        <div className="px-4">
          <dt className="text-text-secondary text-xs">Valor total do pedido</dt>
          <dd className="text-brand-navy mt-0.5 text-lg font-semibold tabular-nums">
            {formatCents(judged.totalCents)}
          </dd>
        </div>
        <div className="px-4">
          <dt className="text-text-secondary text-xs">Excedente de crédito</dt>
          <dd className="text-danger mt-0.5 text-lg font-semibold tabular-nums">
            {formatCents(judged.excessCents)}
          </dd>
        </div>
      </dl>
    </div>
  );
}

// Offered while the reviewed draft is blocked for insufficient credit (RN-03).
export function ForwardToFinance({
  client,
  actor,
  items,
  priceChange,
  onSessionRefused,
  onAttempt,
  orderId,
  draftRevision,
  customer,
  judged,
}: ForwardToFinanceProps) {
  const [open, setOpen] = useState(false);
  const [justification, setJustification] = useState("");
  const fieldId = useId();
  // The pending state renders a moment after the request leaves; this holds a
  // repeated click in between.
  const sent = useRef(false);
  const navigate = useNavigate();
  const forward = useForwardToFinance(client, actor, orderId);
  useReportSessionRefusal(forward.error, onSessionRefused);
  const trimmed = justification.trim();
  const canForward = trimmed.length > 0 && !forward.isPending;

  // The order detail opens once the dialog has faded out.
  function submit(close: ModalDialogControls["close"]) {
    if (!canForward || sent.current) return;
    sent.current = true;
    onAttempt();

    forward.mutate(
      {
        draftRevision,
        justification: trimmed,
        priceConfirmationId: priceChange?.confirmationId,
      },
      {
        onError: () => {
          sent.current = false;
        },
        onSuccess: () =>
          close(() => void navigate(`/pedidos/${encodeURIComponent(orderId)}`)),
      },
    );
  }

  const refused = forward.error ? forwardFailureText(forward.error) : null;

  return (
    <>
      <div className="space-y-2">
        <p className="text-text-secondary text-sm">
          Acima do limite, o pedido só sai com a aprovação do financeiro.
        </p>
        <button
          className={`${outlineButton} w-full`}
          onClick={() => setOpen(true)}
          type="button"
        >
          Encaminhar ao financeiro
        </button>
      </div>
      {open ? (
        <ModalDialog
          icon="wallet"
          onClose={() => {
            setOpen(false);
            forward.reset();
            sent.current = false;
          }}
          animateExit
          dismissible={!forward.isPending}
          shortRise
          size="wide"
          title="Encaminhar ao financeiro"
          footer={({ close, closing }) => (
            <>
              <button
                className={`${outlineButton} flex-1 sm:flex-none`}
                disabled={closing || forward.isPending}
                onClick={() => close()}
                type="button"
              >
                Cancelar
              </button>
              <button
                className={`${forwardButton} flex-1 sm:flex-none`}
                disabled={!canForward || closing}
                onClick={() => submit(close)}
                type="button"
              >
                <LineIcon name="send" />
                {forward.isPending || forward.isSuccess
                  ? "Encaminhando…"
                  : "Encaminhar ao financeiro"}
              </button>
            </>
          )}
        >
          <JudgedSummary customer={customer} judged={judged} />
          <p className="text-text-primary mt-4 flex gap-2.5 text-sm">
            <span className="mt-0.5">
              <LineIcon name="triangleAlert" />
            </span>
            O pedido ultrapassa o crédito disponível e precisa de aprovação
            financeira para ser enviado ao ERP.
          </p>
          {priceChange ? (
            <div className="mt-4">
              <p className="text-text-primary text-sm">
                O ERP informou novos preços. Encaminhar confirma os novos
                preços.
              </p>
              <ul className="mt-2 space-y-1 text-sm">
                {priceChange.items.map((item) => (
                  <li key={item.productId}>
                    <span className="font-medium break-words">
                      {items.find(
                        ({ productId }) => productId === item.productId,
                      )?.product.description ?? "Produto"}
                    </span>{" "}
                    <span className="text-text-secondary tabular-nums">
                      {formatCents(item.oldUnitPriceCents)} →{" "}
                      {formatCents(item.newUnitPriceCents)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <label
            className="text-text-primary mt-5 block text-sm font-semibold"
            htmlFor={fieldId}
          >
            Justificativa para o financeiro
          </label>
          <textarea
            className={justificationInput}
            id={fieldId}
            maxLength={MAX_JUSTIFICATION}
            onChange={(event) => setJustification(event.target.value)}
            placeholder="Descreva por que este pedido deve ser aprovado mesmo acima do crédito disponível."
            required
            rows={5}
            value={justification}
          />
          <p className="text-text-secondary mt-1.5 text-right text-xs tabular-nums">
            {justification.length}/{MAX_JUSTIFICATION} caracteres
          </p>
          {refused ? (
            <Notice className="mt-3" role="alert" tone="error">
              <p>{refused}</p>
            </Notice>
          ) : null}
        </ModalDialog>
      ) : null}
    </>
  );
}
