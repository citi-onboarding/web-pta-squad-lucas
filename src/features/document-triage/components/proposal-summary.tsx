import type { CSSProperties } from "react";

import { formatCnpj } from "../lib/format-cnpj";
import type { TriageCustomer } from "../types/customer-decision";
import { LockIcon } from "./proposal-icons";
import { entrance } from "./proposal-styles";

export type SummaryCounts = {
  document: number;
  calculated: number;
  attention: number;
  changed: number;
};

type ProposalSummaryProps = {
  headingId: string;
  // As typed, or "Não informado".
  number: string;
  // Shown with its code and CNPJ once known.
  customer: TriageCustomer | null;
  counts: SummaryCounts;
  // Counted once any value differs from the proposal.
  showsChanged: boolean;
  // "Confira os valores. Nada foi salvo.", until the contract may be stored.
  showsCheckNote: boolean;
  // Who may not register reads why.
  isReadOnly: boolean;
};

const groups = [
  { key: "document", label: "Do documento", dot: "bg-proposal-document-mark" },
  { key: "calculated", label: "Calculado", dot: "bg-proposal-calculated-mark" },
  { key: "attention", label: "Atenção", dot: "bg-brand-amber" },
  { key: "changed", label: "Alterado", dot: "bg-proposal-changed-on-navy" },
] as const;

// The bar shows where the values come from.
const segments = groups.slice(0, 2);

// ".banner": the number, the customer, and the counts of the proposal, on the
// navy with its amber glow and hairline texture.
export function ProposalSummary({
  headingId,
  number,
  customer,
  counts,
  showsChanged,
  showsCheckNote,
  isReadOnly,
}: ProposalSummaryProps) {
  const shown = groups.filter(
    (group) => group.key !== "changed" || showsChanged,
  );
  const hasSegments = segments.some((group) => counts[group.key] > 0);

  return (
    <header
      className={`rounded-proposal-frame shadow-proposal-banner relative [background-image:var(--proposal-glow-amber),var(--proposal-texture-hairline),linear-gradient(135deg,var(--color-brand-navy),var(--color-proposal-navy-deep))] px-4 pt-4 pb-3.5 text-white ${entrance}`}
      style={{ "--proposal-stagger-index": 0 } as CSSProperties}
    >
      <h2
        className="text-brand-amber mb-1 text-[11px] leading-[1.3] font-bold tracking-[0.1em] uppercase"
        id={headingId}
      >
        Proposta de cadastro do contrato
      </h2>
      <p className="font-mono text-[26px] leading-[1.15] font-bold tracking-[-0.01em] [overflow-wrap:anywhere]">
        {number}
      </p>
      {customer ? (
        <>
          <p className="mt-1 text-[15px] leading-[1.35] font-bold [overflow-wrap:anywhere]">
            {customer.name}
          </p>
          <p className="text-on-navy-muted mt-0.5 text-xs [overflow-wrap:anywhere]">
            código{" "}
            <span className="font-mono tabular-nums">{customer.erpId}</span> ·
            CNPJ{" "}
            <span className="font-mono tabular-nums">
              {formatCnpj(customer.cnpj)}
            </span>
          </p>
        </>
      ) : null}

      <div className="border-proposal-inverse-line mt-3 flex flex-col gap-2 border-t pt-2.5">
        {showsCheckNote ? (
          <p className="flex items-center gap-2 text-[12.5px]">
            <span
              aria-hidden="true"
              className="bg-brand-amber size-[7px] shrink-0 rounded-full"
            />
            Confira os valores. Nada foi salvo.
          </p>
        ) : null}
        {isReadOnly ? (
          <p className="flex items-center gap-2 text-[12.5px]">
            <LockIcon />
            <span>
              Somente o gerente comercial pode cadastrar este contrato.
            </span>
          </p>
        ) : null}
        {hasSegments ? (
          <div
            aria-hidden="true"
            className="flex h-1.5 gap-[3px] overflow-hidden rounded-full"
          >
            {segments.map((group) =>
              counts[group.key] > 0 ? (
                <span
                  className={`${group.dot} motion-safe:animate-proposal-segment block h-full origin-left`}
                  key={group.key}
                  style={{ flex: `${counts[group.key]} 1 0` }}
                />
              ) : null,
            )}
          </div>
        ) : null}
        <ul
          aria-label="Resumo dos valores"
          className="text-on-navy-muted flex flex-wrap gap-x-3.5 gap-y-1 text-xs"
        >
          {shown.map((group) => (
            <li
              className={`inline-flex items-center gap-1.5 ${group.key === "changed" ? "motion-safe:animate-proposal-mark" : ""}`}
              key={group.key}
            >
              <span
                aria-hidden="true"
                className={`${group.dot} size-2 shrink-0 rounded-full`}
              />
              <span>{group.label}</span>{" "}
              <strong className="font-mono text-white tabular-nums">
                {counts[group.key]}
              </strong>
            </li>
          ))}
        </ul>
      </div>
    </header>
  );
}
