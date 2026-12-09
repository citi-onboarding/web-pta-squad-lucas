import { useId, useState } from "react";
import { useNavigate } from "react-router-dom";

import { ModalDialog } from "@/shared/components/modal-dialog";
import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";

import { getRefusal } from "../lib/failures";
import { useForwardToFinance } from "../queries/use-forward-to-finance";
import { Notice } from "./notice";
import { navyButton, outlineButton } from "./styles";

const MAX_JUSTIFICATION = 500;

function forwardFailureText(error: Error) {
  if (getRefusal(error)?.code === "order-draft-changed") {
    return "O rascunho mudou. Revise os itens antes de encaminhar.";
  }
  if (error instanceof ApiError && error.status === 503) {
    return "Não foi possível consultar o crédito atual no ERP. Tente de novo em instantes.";
  }
  return "Não foi possível encaminhar o pedido ao financeiro. Tente de novo.";
}

type ForwardToFinanceProps = {
  client: ApiClient;
  orderId: string;
  draftRevision: string;
};

// Offered while the reviewed draft is blocked for insufficient credit (RN-03).
export function ForwardToFinance({
  client,
  orderId,
  draftRevision,
}: ForwardToFinanceProps) {
  const [open, setOpen] = useState(false);
  const [justification, setJustification] = useState("");
  const fieldId = useId();
  const navigate = useNavigate();
  const forward = useForwardToFinance(client, orderId);
  const trimmed = justification.trim();
  const canForward = trimmed.length > 0 && !forward.isPending;

  function submit() {
    if (!canForward) return;

    forward.mutate(
      { draftRevision, justification: trimmed },
      {
        onSuccess: () =>
          void navigate(`/pedidos/${encodeURIComponent(orderId)}`),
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
          }}
          title="Encaminhar ao financeiro"
          footer={
            <>
              <button
                className={outlineButton}
                onClick={() => setOpen(false)}
                type="button"
              >
                Cancelar
              </button>
              <button
                className={navyButton}
                disabled={!canForward}
                onClick={submit}
                type="button"
              >
                {forward.isPending ? "Encaminhando…" : "Encaminhar"}
              </button>
            </>
          }
        >
          <label className="block text-sm font-medium" htmlFor={fieldId}>
            Justificativa para o financeiro
          </label>
          <textarea
            className="border-border-default mt-1 w-full rounded-md border p-2 text-sm"
            id={fieldId}
            maxLength={MAX_JUSTIFICATION}
            onChange={(event) => setJustification(event.target.value)}
            rows={4}
            value={justification}
          />
          <p className="text-text-secondary mt-1 text-xs">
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
