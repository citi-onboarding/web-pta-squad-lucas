import type { CSSProperties, ReactNode } from "react";

import { formatCnpj } from "../lib/format-cnpj";
import type { TriageCustomer } from "../types/customer-decision";
import { LockIcon } from "./proposal-icons";
import { entrance } from "./proposal-styles";

// The large first line of a summary: the contract number, or the customer of
// an order draft.
export const summaryHeadline =
  "text-[26px] leading-[1.15] font-bold tracking-[-0.01em] [overflow-wrap:anywhere]";

// The muted line under the customer's name.
export const summaryDetail =
  "text-on-navy-muted mt-0.5 text-xs [overflow-wrap:anywhere]";

// ".banner": a flat strip of the institutional surface that opens a proposal,
// with its small amber title, its own lines, and its notes under a divider.
export function SummaryBanner({
  headingId,
  title,
  children,
  notes,
}: {
  headingId: string;
  title: string;
  children: ReactNode;
  notes: ReactNode;
}) {
  return (
    <header
      className={`bg-surface-institutional border-proposal-banner-line rounded-proposal-frame border px-4 pt-4 pb-3.5 text-white shadow-(--shadow-proposal-frame) ${entrance}`}
      style={{ "--proposal-stagger-index": 0 } as CSSProperties}
    >
      <h2
        className="text-brand-amber mb-1 text-[11px] leading-[1.3] font-bold tracking-[0.1em] uppercase"
        id={headingId}
      >
        {title}
      </h2>
      {children}

      <div className="border-proposal-inverse-line mt-3 flex flex-col gap-2 border-t pt-2.5 empty:hidden">
        {notes}
      </div>
    </header>
  );
}

// The single amber dot line of a summary.
export function CheckNote() {
  return (
    <p className="flex items-center gap-2 text-[12.5px]">
      <span
        aria-hidden="true"
        className="bg-brand-amber size-[7px] shrink-0 rounded-full"
      />
      Confira os valores. Nada foi salvo.
    </p>
  );
}

// A customer's code and formatted CNPJ, in the muted line.
export function SummaryCustomerCodes({
  customer,
}: {
  customer: TriageCustomer;
}) {
  return (
    <p className={summaryDetail}>
      código <span className="tabular-nums">{customer.erpId}</span> · CNPJ{" "}
      <span className="tabular-nums">{formatCnpj(customer.cnpj)}</span>
    </p>
  );
}

type ProposalSummaryProps = {
  headingId: string;
  // As typed, or "Não informado".
  number: string;
  // Shown with its code and CNPJ once known.
  customer: TriageCustomer | null;
  // How many values differ from the proposal; shown once there is one.
  changedCount: number;
  // "Confira os valores. Nada foi salvo.", until the contract may be stored.
  showsCheckNote: boolean;
  // Who may not register reads why.
  isReadOnly: boolean;
};

// The number, the customer, and the changes of the contract proposal.
export function ProposalSummary({
  headingId,
  number,
  customer,
  changedCount,
  showsCheckNote,
  isReadOnly,
}: ProposalSummaryProps) {
  return (
    <SummaryBanner
      headingId={headingId}
      notes={
        <>
          {showsCheckNote ? <CheckNote /> : null}
          {isReadOnly ? (
            <p className="flex items-center gap-2 text-[12.5px]">
              <LockIcon />
              <span>
                Somente o gerente comercial pode cadastrar este contrato.
              </span>
            </p>
          ) : null}
          {changedCount > 0 ? (
            <p className="text-proposal-changed-on-navy motion-safe:animate-proposal-mark self-start text-xs font-bold">
              Alterado <span className="tabular-nums">{changedCount}</span>
            </p>
          ) : null}
        </>
      }
      title="Proposta de cadastro do contrato"
    >
      <p className={`${summaryHeadline} tabular-nums`}>{number}</p>
      {customer ? (
        <>
          <p className="mt-1 text-[15px] leading-[1.35] font-bold [overflow-wrap:anywhere]">
            {customer.name}
          </p>
          <SummaryCustomerCodes customer={customer} />
        </>
      ) : null}
    </SummaryBanner>
  );
}
