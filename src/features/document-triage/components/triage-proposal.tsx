import { useId, useState } from "react";

import { classificationLabels } from "../lib/classification-labels";
import { formatCnpj } from "../lib/format-cnpj";
import type { ReviewState } from "../lib/order-review";
import { stepLabels } from "../lib/step-labels";
import type { OpenRequest, TriageResult } from "../types/triage";
import type { ContractRegistration } from "./contract-form";
import { ContractProposalView } from "./contract-proposal-view";
import { OrderReview } from "./order-review";
import { ProposalNotes, ProposalSteps } from "./proposal-closing";
import { ProposalDocumentType } from "./proposal-document-type";

const section = "border-border-default border-b px-5 py-4";
const sectionTitle =
  "text-brand-navy mb-2 text-xs font-semibold tracking-wide uppercase";
const chevron = (
  <svg
    aria-hidden="true"
    className="size-4 duration-200 group-open:rotate-90 motion-safe:transition-transform"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.6"
    viewBox="0 0 24 24"
  >
    <path d="m9 6 6 6-6 6" />
  </svg>
);
const summary =
  "text-text-secondary hover:text-brand-navy flex cursor-pointer list-none items-center gap-2 font-medium [&::-webkit-details-marker]:hidden";

type Customer = TriageResult["customer"]["options"][number];

function CustomerDetails({ customer }: { customer: Customer }) {
  return (
    <>
      <strong className="block font-semibold">{customer.name}</strong>{" "}
      <span className="text-text-secondary block text-xs tabular-nums">
        código {customer.erpId} · CNPJ {formatCnpj(customer.cnpj)}
      </span>
    </>
  );
}

// The state of the match, in words; the dot only repeats it.
function MatchState({ dot, label }: { dot: string; label: string }) {
  return (
    <p className="mb-2 flex items-center gap-2 text-xs font-semibold">
      <span aria-hidden="true" className={`size-2 rounded-full ${dot}`} />
      {label}
    </p>
  );
}

type ChoiceProps = {
  chosenId: string | undefined;
  onChoose: (customerId: string) => void;
};

function CustomerChoice({
  options,
  chosenId,
  onChoose,
}: ChoiceProps & { options: Customer[] }) {
  const groupName = useId();
  const chosen = options.find((option) => option.id === chosenId);

  return (
    <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-3 text-amber-950">
      <MatchState
        dot="bg-brand-amber"
        label="Conferência necessária · sem correspondência automática"
      />
      <p>Uma pessoa deve escolher o cliente entre as opções:</p>
      <fieldset className="mt-2 min-w-0">
        <legend className="text-brand-navy font-semibold">
          Escolha o cliente
        </legend>
        {options.map((option) => (
          <label
            className="border-border-default hover:bg-surface-hover has-checked:border-focus has-checked:bg-surface-selected text-text-primary bg-surface-card mt-2 flex cursor-pointer items-start gap-3 rounded-md border px-3 py-2.5 motion-safe:transition-colors"
            key={option.id}
          >
            <input
              checked={option.id === chosenId}
              className="accent-brand-navy mt-1"
              name={groupName}
              onChange={() => onChoose(option.id)}
              type="radio"
            />
            <span className="min-w-0">
              <CustomerDetails customer={option} />
            </span>
          </label>
        ))}
      </fieldset>
      {/* Present before any choice, so that the change is announced. */}
      <div className="mt-3" role="status">
        {chosen ? (
          <>
            <p className="font-semibold">Cliente escolhido · seleção manual</p>
            <p>
              <CustomerDetails customer={chosen} />
            </p>
            <p className="text-sm">
              A escolha vale apenas nesta tela e não foi salva.
            </p>
          </>
        ) : null}
      </div>
    </div>
  );
}

function CustomerOutcome({
  decision,
  ...choice
}: ChoiceProps & { decision: TriageResult["customer"] }) {
  if (decision.outcome === "confirmed" && decision.match) {
    return (
      <>
        <MatchState
          dot="bg-success"
          label="Correspondência automática · confirmado pelo CNPJ"
        />
        <p>Cliente confirmado pelo CNPJ:</p>
        <p>
          <CustomerDetails customer={decision.match} />
        </p>
      </>
    );
  }

  if (decision.outcome === "needs_choice") {
    return <CustomerChoice options={decision.options} {...choice} />;
  }

  return (
    <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-3 text-amber-950">
      <MatchState dot="bg-brand-amber" label="Sem correspondência" />
      <p>Cliente não encontrado.</p>
    </div>
  );
}

// What the footer says about the customer, so it stays in sight while the
// panel is scrolled. Nothing here is saved.
function footerText(
  decision: TriageResult["customer"],
  chosenId: string | undefined,
) {
  if (decision.outcome === "confirmed") {
    return "Cliente: correspondência automática.";
  }

  if (decision.outcome === "needs_choice") {
    return decision.options.some((option) => option.id === chosenId)
      ? "Cliente: seleção manual."
      : "Cliente: aguardando escolha.";
  }

  return "Cliente: sem correspondência.";
}

// The contract proposal of S3-04 in the review panel. The prototype's order:
// summary, type, warnings, sections, notes, steps. Its own save bar replaces
// the panel's footer, whose "nothing was saved" may stop being true.
function ContractResult({
  result,
  registration,
}: {
  result: TriageResult & {
    contractProposal: NonNullable<TriageResult["contractProposal"]>;
  };
  registration: ContractRegistration | undefined;
}) {
  // Once the contract of this result is stored, or may be, "nothing was saved"
  // is no longer true, and stays so whatever a later save answers.
  const [mayBeStored, setMayBeStored] = useState(false);

  return (
    <div className="min-w-0 px-4 pt-4 pb-6">
      <ContractProposalView
        documentType={
          <ProposalDocumentType result={result} showsNotice={!mayBeStored} />
        }
        mayBeStored={mayBeStored}
        proposal={result.contractProposal}
        registration={
          registration && {
            ...registration,
            onContractRegistered: () => {
              setMayBeStored(true);
              registration.onContractRegistered();
            },
          }
        }
      />

      <ProposalNotes notes={result.notes} staggerIndex={7} />
      <ProposalSteps staggerIndex={8} steps={result.steps} />
    </div>
  );
}

type ProposalProps = ChoiceProps & {
  result: TriageResult;
  className?: string;
  reviewState: ReviewState;
  onReviewStateChange: (state: ReviewState) => void;
  onOpenDraft: (request: OpenRequest) => void;
  isOpeningDraft: boolean;
  openDraftFailure: string | null;
  registration?: ContractRegistration | undefined;
};

export function TriageProposal({
  result,
  className = "",
  reviewState,
  onReviewStateChange,
  onOpenDraft,
  isOpeningDraft,
  openDraftFailure,
  registration,
  ...choice
}: ProposalProps) {
  const { contractProposal, orderProposal } = result;
  const isOrderDraft = result.classification === "order" && orderProposal;

  if (contractProposal || isOrderDraft) {
    return (
      // Scrolls on its own only beside the document: on a narrow screen the page
      // scrolls, so that "Salvar contrato" and "Abrir na montagem" stay at the
      // bottom of the window.
      <section
        aria-label="Proposta de triagem"
        className={`motion-safe:animate-results-in text-text-primary bg-surface-card flex min-h-0 min-w-0 flex-col text-sm break-words lg:overflow-y-auto ${className}`}
      >
        {contractProposal ? (
          <ContractResult
            registration={registration}
            result={{ ...result, contractProposal }}
          />
        ) : orderProposal ? (
          <div className="min-w-0 px-4 pt-4 pb-6">
            <OrderReview
              chosenCustomerId={choice.chosenId ?? null}
              isOpening={isOpeningDraft}
              onChooseCustomer={choice.onChoose}
              onOpen={onOpenDraft}
              onStateChange={onReviewStateChange}
              openFailure={openDraftFailure}
              proposal={orderProposal}
              result={result}
              state={reviewState}
            />
          </div>
        ) : null}
      </section>
    );
  }

  return (
    <section
      aria-label="Proposta de triagem"
      className={`motion-safe:animate-results-in text-text-primary bg-surface-card flex min-h-0 min-w-0 flex-col overflow-y-auto text-sm break-words ${className}`}
    >
      <p className="border-b border-amber-200 bg-amber-50 px-5 py-2.5 text-amber-950">
        Esta é uma proposta para você conferir. Nada foi salvo.
      </p>

      <div className={section}>
        <h3 className={sectionTitle}>Tipo de documento</h3>
        <p className="text-brand-navy text-2xl font-semibold">
          {classificationLabels[result.classification]}
        </p>
        <details className="group mt-2">
          <summary className={summary}>
            {chevron}
            Justificativa
          </summary>
          <p className="mt-2 pl-6">{result.reason}</p>
        </details>
      </div>

      <div className={section}>
        <h3 className={sectionTitle}>Cliente</h3>
        <CustomerOutcome decision={result.customer} {...choice} />
      </div>

      <div className={section}>
        <h3 className={sectionTitle}>Pontos de atenção</h3>
        {result.notes.length === 0 ? (
          <p>Nenhuma observação.</p>
        ) : (
          <ul className="marker:text-brand-amber list-disc space-y-1 pl-5">
            {result.notes.map((note, index) => (
              <li key={index}>{note}</li>
            ))}
          </ul>
        )}
      </div>

      <details className={`group ${section}`}>
        <summary className={summary}>
          {chevron}
          Passo a passo
        </summary>
        <ol className="mt-3 list-decimal space-y-1 pl-5">
          {result.steps.map((step, index) => (
            <li key={index}>
              <strong>{stepLabels[step.kind]}</strong>:{" "}
              <span>{step.description}</span>
            </li>
          ))}
        </ol>
      </details>

      <p className="border-border-default text-text-secondary bg-surface-card sticky bottom-0 mt-auto border-t px-5 py-2.5 text-xs">
        {footerText(result.customer, choice.chosenId)} Nada foi salvo.
      </p>
    </section>
  );
}
