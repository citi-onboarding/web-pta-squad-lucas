import type { ReactNode } from "react";

import { formatCents } from "../lib/format";
import type { CreditBlock, CreditDecision, Draft } from "../types/order";
import { failure, muted } from "./styles";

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

function BlockReason({ block }: { block: CreditBlock }) {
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
  draft: Draft;
  // The block the current ERP data raised for this saved draft.
  block: CreditBlock | null;
  // Submission progress and results, announced with the block.
  children: ReactNode;
};

export function CreditStatus({ draft, block, children }: CreditStatusProps) {
  return (
    <div className="mt-4">
      <dl className="grid grid-cols-2 gap-3">
        <div>
          <dt className={muted}>Total do pedido</dt>
          <dd className="font-semibold">{formatCents(draft.totalCents)}</dd>
        </div>
        {/* The ERP limit of an amount block replaces the synchronized one. */}
        {block?.kind === "insufficient-credit" ? null : (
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
        {block ? null : describeDecision(draft.creditDecision)}
      </p>
      <div aria-live="polite" className="mt-2">
        {block ? (
          <div className={`font-medium ${failure}`}>
            <BlockReason block={block} />
          </div>
        ) : null}
        {children}
      </div>
    </div>
  );
}
