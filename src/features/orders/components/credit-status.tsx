import { useState } from "react";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { getCreditCheck } from "../api/order-endpoints";
import { getBlockedReason } from "../lib/failures";
import { formatCents } from "../lib/format";
import type { CreditCheck, CreditDecision, Draft } from "../types/order";
import { button, failure, muted } from "./styles";

const blockedStatus = {
  BLOCKED: "bloqueado",
  INACTIVE: "inativo",
  PROSPECT: "em prospecção",
} as const;

// The server decides; the editor only words the decision of the saved draft.
function describeDecision(decision: CreditDecision) {
  switch (decision.kind) {
    case "allowed":
      return "Crédito liberado";
    case "customer-not-active":
      return `Pedido bloqueado: cliente ${blockedStatus[decision.customerStatus]}.`;
    case "insufficient-credit":
      return `Pedido bloqueado: o total excede o crédito disponível em ${formatCents(decision.excessCents)}.`;
  }
}

// A check of one saved state of the draft; without a result it is still running.
type Check = { draft: Draft; result?: CreditCheck };

type Block = Extract<
  CreditCheck,
  { kind: "customer-not-active" | "insufficient-credit" }
>;

function isBlock(result: CreditCheck | undefined): result is Block {
  return (
    result?.kind === "customer-not-active" ||
    result?.kind === "insufficient-credit"
  );
}

function BlockReason({ block }: { block: Block }) {
  if (block.kind === "customer-not-active") {
    return (
      <p>{`Envio bloqueado: cliente ${blockedStatus[block.customerStatus]}.`}</p>
    );
  }

  return (
    <>
      <p>Envio bloqueado: o total excede o limite disponível.</p>
      <ul>
        <li>Limite disponível: {formatCents(block.availableCreditCents)}</li>
        <li>Total: {formatCents(block.totalCents)}</li>
        <li>Excedente: {formatCents(block.excessCents)}</li>
      </ul>
    </>
  );
}

type CreditStatusProps = {
  client: ApiClient;
  draft: Draft;
  // False while a change is pending or failed.
  saved: boolean;
  // The draft is no longer accessible or editable.
  onRefused: (error: Error) => void;
};

export function CreditStatus({
  client,
  draft,
  saved,
  onRefused,
}: CreditStatusProps) {
  const [check, setCheck] = useState<Check | null>(null);

  // A result belongs to the saved state it was asked for.
  if (check && (!saved || check.draft !== draft)) {
    setCheck(null);
  }

  const result = check?.result;
  const checking = check !== null && !result;
  const canSend =
    saved && draft.items.length > 0 && draft.creditDecision.kind === "allowed";

  async function run() {
    const request: Check = { draft };
    setCheck(request);

    let answer: CreditCheck;

    try {
      answer = await getCreditCheck(client, draft.id);
    } catch (error) {
      if (getBlockedReason(error as Error)) {
        onRefused(error as Error);
        return;
      }

      answer = { kind: "unavailable" };
    }

    // An answer for a request that was dropped is ignored.
    setCheck((current) =>
      current === request ? { draft, result: answer } : current,
    );
  }

  return (
    <div className="mt-4">
      <dl className="grid grid-cols-2 gap-3">
        <div>
          <dt className={muted}>Total do pedido</dt>
          <dd className="font-semibold">{formatCents(draft.totalCents)}</dd>
        </div>
        {/* The ERP limit of an amount block replaces the synchronized one. */}
        {result?.kind === "insufficient-credit" ? null : (
          <div>
            <dt className={muted}>Crédito disponível</dt>
            <dd className="font-semibold">
              {formatCents(draft.availableCreditCents)}
            </dd>
          </div>
        )}
      </dl>
      <p
        aria-live="polite"
        className={`mt-2 font-medium ${
          draft.creditDecision.kind === "allowed" ? "" : failure
        }`}
      >
        {isBlock(result) ? null : describeDecision(draft.creditDecision)}
      </p>
      <div aria-live="polite" className="mt-2">
        {checking ? <p>Conferindo crédito no ERP…</p> : null}
        {result?.kind === "allowed" ? (
          <p className="font-medium">
            Crédito confirmado no ERP. O envio do pedido ainda não está
            disponível.
          </p>
        ) : null}
        {isBlock(result) ? (
          <div className={`font-medium ${failure}`}>
            <BlockReason block={result} />
          </div>
        ) : null}
        {result?.kind === "unavailable" ? (
          <p className={failure}>Não foi possível conferir o crédito no ERP.</p>
        ) : null}
      </div>
      {canSend && (!result || result.kind === "unavailable") ? (
        <button
          className={`${button} mt-2`}
          disabled={checking}
          onClick={() => void run()}
          type="button"
        >
          {result ? "Tentar novamente" : "Enviar ao ERP"}
        </button>
      ) : null}
    </div>
  );
}
