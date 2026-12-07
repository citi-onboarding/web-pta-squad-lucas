import { useId } from "react";
import type { CSSProperties, ReactNode } from "react";

import { formatCalendarDay } from "@/shared/lib/calendar-day";
import { formatCents } from "@/shared/lib/format-cents";

import {
  calendarToday,
  contractTimeline,
  noticeStatus,
} from "../lib/contract-timeline";
import {
  needsAttention,
  proposalCounts,
  valueSource,
  valueState,
} from "../lib/proposal-marks";
import { KEY_DAYS, PROPOSAL_SECTIONS } from "../lib/proposal-sections";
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
import { ContractTimelineView } from "./contract-timeline-view";
import { CustomerDetails } from "./customer-details";
import { ProposalFieldNotes } from "./proposal-field-notes";
import { WarningIcon } from "./proposal-icons";
import { ProposalSection } from "./proposal-section";
import {
  capsLabel,
  entrance,
  fieldLabel,
  keyDay,
  keyValue,
  plainValue,
  valueCard,
  warningBox,
} from "./proposal-styles";
import { ProposalSummary } from "./proposal-summary";
import { ProposalValueMarks } from "./proposal-value-marks";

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
      <div className={plainValue}>
        <p>{customerOutcomeTexts.confirmed}</p>
        <p className="mt-0.5">
          <CustomerDetails customer={decision.match} />
        </p>
      </div>
    );
  }

  if (decision.outcome === "needs_choice") {
    return (
      <div className={plainValue}>
        <p>{customerOutcomeTexts.needs_choice}</p>
        <ul className="mt-0.5 list-disc pl-5">
          {decision.options.map((option) => (
            <li key={option.id}>
              <CustomerDetails customer={option} />
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return <p className={plainValue}>{customerOutcomeTexts.not_found}</p>;
}

// The proposed value of each field, as text.
function shownValue(field: ProposalField, proposed: ProposedContract) {
  switch (field) {
    case "customer":
      return <CustomerValue decision={proposed.customer} />;
    case "startDate":
    case "endDate":
    case "noticeDeadline":
      return shownDay(proposed[field]);
    case "autoRenew":
    case "hasAmendment":
      return shownYesNo(proposed[field]);
    case "minVolumeCents":
      return proposed.minVolumeCents === null
        ? NOT_STATED
        : formatCents(proposed.minVolumeCents);
    default:
      return proposed[field] ?? NOT_STATED;
  }
}

// The look of a value shown as text, and of its label (".kv" values under
// the small capital ".lbk" labels).
function valueClass(field: ProposalField) {
  if (KEY_DAYS.includes(field)) {
    return keyDay;
  }

  if (field === "minVolumeCents") {
    return keyValue;
  }

  return field === "number" ? `${plainValue} font-mono` : plainValue;
}

function labelClass(field: ProposalField) {
  return KEY_DAYS.includes(field) || field === "minVolumeCents"
    ? capsLabel
    : fieldLabel;
}

// A value of the proposal, read only, on its card.
function ShownValue({
  field,
  proposal,
}: {
  field: ProposalField;
  proposal: ContractProposal;
}) {
  const attention = needsAttention(field, proposal);
  const state = valueState({ attention });
  const value = shownValue(field, proposal.proposed);

  return (
    <div className={valueCard[state]} data-state={state}>
      <ProposalValueMarks
        attention={attention}
        source={valueSource(field, proposal)}
      />
      <dl>
        <dt className={`${labelClass(field)} mb-1.5`}>
          {proposalFieldLabels[field]}
        </dt>
        <dd className="clear-both min-w-0">
          {field === "customer" ? (
            value
          ) : (
            <p className={valueClass(field)}>{value}</p>
          )}
          <ProposalFieldNotes field={field} proposal={proposal} />
        </dd>
      </dl>
    </div>
  );
}

// The values for who may not register, section by section, in one column.
function ShownSections({ proposal }: { proposal: ContractProposal }) {
  return PROPOSAL_SECTIONS.map((section, index) => (
    <ProposalSection index={index + 3} key={section.key} section={section.key}>
      {section.key === "term" ? (
        <ContractTimelineView
          status={noticeStatus(proposal.proposed, calendarToday(new Date()))}
          timeline={contractTimeline(proposal.proposed)}
        />
      ) : null}
      {section.values.map((field) => (
        <ShownValue field={field} key={field} proposal={proposal} />
      ))}
    </ProposalSection>
  ));
}

// ".wbox": the warnings of the proposal, beside an amber picture.
function WarningSummary({
  warnings,
}: {
  warnings: ContractProposal["warnings"];
}) {
  const titleId = useId();

  return (
    <div
      className={`${warningBox} mt-3.5 ${entrance}`}
      style={{ "--proposal-stagger-index": 2 } as CSSProperties}
    >
      <span
        aria-hidden="true"
        className="bg-proposal-amber-soft text-proposal-attention-ink rounded-proposal-control inline-flex size-8 shrink-0 items-center justify-center"
      >
        <WarningIcon size={18} />
      </span>
      <div className="min-w-0">
        <h3
          className="mb-1 text-[14.5px] leading-[1.3] font-extrabold"
          id={titleId}
        >
          Avisos para conferir
        </h3>
        {warnings.length === 0 ? (
          <p>Nenhum aviso para conferir.</p>
        ) : (
          <ul
            aria-labelledby={titleId}
            className="flex list-disc flex-col gap-[3px] pl-[18px]"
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
      </div>
    </div>
  );
}

function confirmedCustomer(decision: ProposedContract["customer"]) {
  return decision.outcome === "confirmed" ? decision.match : null;
}

type ContractProposalViewProps = {
  proposal: ContractProposal;
  // Present only for who may register a contract.
  registration: ContractRegistration | undefined;
  // The contract is saved, or may be.
  mayBeStored: boolean;
  // The type of the document, shown right under the summary.
  documentType: ReactNode;
};

export function ContractProposalView({
  proposal,
  registration,
  mayBeStored,
  documentType,
}: ContractProposalViewProps) {
  const headingId = useId();
  const warnings = <WarningSummary warnings={proposal.warnings} />;

  return (
    <section aria-labelledby={headingId} className="min-w-0">
      {registration ? (
        <ContractForm
          {...registration}
          proposal={proposal}
          summary={(values, changed) => (
            <>
              <ProposalSummary
                counts={proposalCounts(proposal, changed)}
                customer={values.customer}
                headingId={headingId}
                isReadOnly={false}
                number={values.number.trim() ? values.number : NOT_STATED}
                showsChanged={changed.length > 0}
                showsCheckNote={!mayBeStored}
              />
              {documentType}
            </>
          )}
          warnings={warnings}
        />
      ) : (
        <>
          <ProposalSummary
            counts={proposalCounts(proposal, [])}
            customer={confirmedCustomer(proposal.proposed.customer)}
            headingId={headingId}
            isReadOnly
            number={proposal.proposed.number ?? NOT_STATED}
            showsChanged={false}
            showsCheckNote={!mayBeStored}
          />
          {documentType}
          {warnings}
          <ShownSections proposal={proposal} />
        </>
      )}
    </section>
  );
}
