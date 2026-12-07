import { useId } from "react";
import type { ReactNode } from "react";

import { formatCalendarDay } from "@/shared/lib/calendar-day";
import { formatCents } from "@/shared/lib/format-cents";

import {
  customerOutcomeTexts,
  proposalFieldLabels,
  warningTexts,
} from "../lib/proposal-texts";
import type { ProposalField } from "../lib/proposal-texts";
import type {
  ContractProposal,
  ProposedContract,
} from "../types/contract-proposal";
import { ContractForm } from "./contract-form";
import type { ContractRegistration } from "./contract-form";
import { CustomerDetails } from "./customer-details";
import { ProposalFieldNotes } from "./proposal-field-notes";
import { warningBox } from "./proposal-styles";

const NOT_STATED = "Não informado";

function shownDay(value: string | null) {
  return value ? formatCalendarDay(value) : NOT_STATED;
}

function shownYesNo(value: boolean) {
  return value ? "Sim" : "Não";
}

function CustomerValue({
  decision,
}: {
  decision: ProposedContract["customer"];
}) {
  if (decision.outcome === "confirmed" && decision.match) {
    return (
      <div>
        <p>{customerOutcomeTexts.confirmed}</p>
        <p>
          <CustomerDetails customer={decision.match} />
        </p>
      </div>
    );
  }

  if (decision.outcome === "needs_choice") {
    return (
      <div>
        <p>{customerOutcomeTexts.needs_choice}</p>
        <ul className="list-disc pl-5">
          {decision.options.map((option) => (
            <li key={option.id}>
              <CustomerDetails customer={option} />
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return <p>{customerOutcomeTexts.not_found}</p>;
}

// The proposed value of each field, as text, in form order.
function shownValues(proposed: ProposedContract): [ProposalField, ReactNode][] {
  return [
    ["number", proposed.number ?? NOT_STATED],
    ["customer", <CustomerValue decision={proposed.customer} />],
    ["startDate", shownDay(proposed.startDate)],
    ["endDate", shownDay(proposed.endDate)],
    ["noticeDays", proposed.noticeDays ?? NOT_STATED],
    ["noticeDeadline", shownDay(proposed.noticeDeadline)],
    ["autoRenew", shownYesNo(proposed.autoRenew)],
    ["hasAmendment", shownYesNo(proposed.hasAmendment)],
    ["paymentTerms", proposed.paymentTerms ?? NOT_STATED],
    [
      "minVolumeCents",
      proposed.minVolumeCents === null
        ? NOT_STATED
        : formatCents(proposed.minVolumeCents),
    ],
  ];
}

function WarningSummary({
  warnings,
}: {
  warnings: ContractProposal["warnings"];
}) {
  const titleId = useId();

  return (
    <>
      <h3 className="mt-4 font-semibold" id={titleId}>
        Avisos para conferir
      </h3>
      {warnings.length === 0 ? (
        <p>Nenhum aviso para conferir.</p>
      ) : (
        <ul
          aria-labelledby={titleId}
          className={`${warningBox} mt-2 list-disc py-2 pr-3 pl-8`}
        >
          {warnings.map(({ code, field }, index) => (
            <li key={index}>
              {field ? (
                <>
                  <strong>{proposalFieldLabels[field]}:</strong>{" "}
                </>
              ) : null}
              {warningTexts[code]}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

type ContractProposalViewProps = {
  proposal: ContractProposal;
  // Present only for who may register a contract.
  registration: ContractRegistration | undefined;
  isSaved: boolean;
  onSaved: () => void;
};

export function ContractProposalView({
  proposal,
  registration,
  isSaved,
  onSaved,
}: ContractProposalViewProps) {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="mt-6 min-w-0 break-words">
      <h2 className="text-lg font-semibold" id={headingId}>
        Proposta de cadastro do contrato
      </h2>
      {isSaved ? null : (
        <p className="text-sm">Confira os valores. Nada foi salvo.</p>
      )}
      {registration ? null : (
        <p className="text-sm">
          Somente o gerente comercial pode cadastrar este contrato.
        </p>
      )}

      <WarningSummary warnings={proposal.warnings} />

      {registration ? (
        <ContractForm {...registration} onSaved={onSaved} proposal={proposal} />
      ) : (
        <dl className="mt-4 flex flex-col gap-4">
          {shownValues(proposal.proposed).map(([field, value]) => (
            <div className="min-w-0" key={field}>
              <dt className="font-semibold">{proposalFieldLabels[field]}</dt>
              <dd className="min-w-0">
                {field === "customer" ? value : <p>{value}</p>}
                <ProposalFieldNotes field={field} proposal={proposal} />
              </dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}
