import { useId, useState } from "react";
import type { CSSProperties } from "react";

import { LONG_TEXTS_LENGTH } from "../lib/long-texts";

import type { TriageCustomer } from "../types/customer-decision";
import type { TriageResult } from "../types/triage";
import type { ContractRegistration } from "./contract-form";
import { ContractProposalView } from "./contract-proposal-view";
import { CustomerDetails } from "./customer-details";
import { entrance, focusRing, linkButton, smallTitle } from "./proposal-styles";

const classificationLabels = {
  order: "Pedido",
  contract: "Contrato",
  other: "Outro documento",
} as const;

const stepLabels = {
  read: "Leitura",
  query: "Consulta",
  conclusion: "Conclusão",
} as const;

const sectionTitle = "mt-6 text-lg font-semibold";

type ChoiceProps = {
  chosenId: string | undefined;
  onChoose: (customerId: string) => void;
};

function CustomerChoice({
  options,
  chosenId,
  onChoose,
}: ChoiceProps & { options: TriageCustomer[] }) {
  const groupName = useId();
  const chosen = options.find((option) => option.id === chosenId);

  return (
    <>
      <p>Uma pessoa deve escolher o cliente entre as opções:</p>
      <fieldset className="mt-2 min-w-0">
        <legend className="font-semibold">Escolha o cliente</legend>
        {options.map((option) => (
          <label className="mt-2 flex items-start gap-2" key={option.id}>
            <input
              checked={option.id === chosenId}
              className="mt-1"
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
            <p className="font-semibold">Cliente escolhido</p>
            <p>
              <CustomerDetails customer={chosen} />
            </p>
            <p className="text-sm">
              A escolha vale apenas nesta tela e não foi salva.
            </p>
          </>
        ) : null}
      </div>
    </>
  );
}

function CustomerOutcome({
  decision,
  ...choice
}: ChoiceProps & { decision: TriageResult["customer"] }) {
  if (decision.outcome === "confirmed" && decision.match) {
    return (
      <>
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

  return <p>Cliente não encontrado.</p>;
}

const PROPOSAL_NOTICE =
  "Esta é uma proposta para você conferir. Nada foi salvo.";

// ".tipo": the type of a contract document, right under its summary, with the
// reason shortened to two lines when long.
function ContractDocumentType({
  result,
  showsNotice,
}: {
  result: TriageResult;
  showsNotice: boolean;
}) {
  const reasonId = useId();
  const isLong = result.reason.length > LONG_TEXTS_LENGTH;
  const [isExpanded, setExpanded] = useState(false);

  return (
    <section
      className={`mt-3.5 ${entrance}`}
      style={{ "--proposal-stagger-index": 1 } as CSSProperties}
    >
      <h2 className={smallTitle}>Tipo de documento</h2>
      <p className="mt-1 text-[17px] leading-[1.3] font-bold">
        {classificationLabels[result.classification]}
      </p>
      <p
        className={`text-ink-soft mt-1 text-[13px] ${isLong && !isExpanded ? "line-clamp-2" : ""}`}
        id={reasonId}
      >
        {result.reason}
      </p>
      {isLong ? (
        <button
          aria-controls={reasonId}
          aria-expanded={isExpanded}
          className={linkButton}
          onClick={() => setExpanded((current) => !current)}
          type="button"
        >
          {isExpanded ? "ver menos" : "ver completo"}
        </button>
      ) : null}
      {showsNotice ? (
        <p className="text-ink-soft mt-1 text-[13px]">{PROPOSAL_NOTICE}</p>
      ) : null}
    </section>
  );
}

function stepItems(steps: TriageResult["steps"]) {
  return steps.map((step, index) => (
    <li key={index}>
      <strong>{stepLabels[step.kind]}</strong>: <span>{step.description}</span>
    </li>
  ));
}

export function TriageProposal({
  result,
  registration,
  ...choice
}: ChoiceProps & {
  result: TriageResult;
  registration: ContractRegistration | undefined;
}) {
  // Once the contract of this result is stored, or may be, "nothing was saved"
  // is no longer true, and stays so whatever a later save answers.
  const [mayBeStored, setMayBeStored] = useState(false);

  if (result.contractProposal) {
    // The prototype's order: summary, type, warnings, sections, notes, steps.
    return (
      <div className="mt-6 min-w-0">
        <ContractProposalView
          documentType={
            <ContractDocumentType result={result} showsNotice={!mayBeStored} />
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

        {/* ".pts": the notes, in a white box with amber markers. */}
        <section
          className={`border-line shadow-proposal-card rounded-proposal-card mt-3.5 border bg-white px-[18px] pt-4 pb-[18px] ${entrance}`}
          style={{ "--proposal-stagger-index": 7 } as CSSProperties}
        >
          <h2 className={smallTitle}>Observações</h2>
          {result.notes.length === 0 ? (
            <p className="text-ink-soft mt-3 text-[13px]">
              Nenhuma observação.
            </p>
          ) : (
            <ul className="text-ink-soft marker:text-brand-amber mt-3 flex list-disc flex-col gap-2.5 pl-[18px] text-[13px] leading-[1.6]">
              {result.notes.map((note, index) => (
                <li key={index}>{note}</li>
              ))}
            </ul>
          )}
        </section>

        {/* "details.steps": the steps, folded. */}
        <details
          className={`border-line rounded-proposal-card mt-3.5 border bg-white ${entrance}`}
          style={{ "--proposal-stagger-index": 8 } as CSSProperties}
        >
          <summary
            className={`rounded-proposal-card cursor-pointer px-[18px] py-3.5 font-semibold ${focusRing}`}
          >
            <h2 className="inline">Passo a passo</h2>
          </summary>
          <ol className="text-ink-soft flex list-decimal flex-col gap-1.5 pr-[18px] pb-4 pl-9 text-[13px] leading-[1.6]">
            {stepItems(result.steps)}
          </ol>
        </details>
      </div>
    );
  }

  return (
    <div className="mt-6 break-words">
      <p className="text-sm">{PROPOSAL_NOTICE}</p>

      <h2 className={sectionTitle}>Tipo de documento</h2>
      <p className="font-semibold">
        {classificationLabels[result.classification]}
      </p>
      <p>{result.reason}</p>

      <h2 className={sectionTitle}>Cliente</h2>
      <CustomerOutcome decision={result.customer} {...choice} />

      <h2 className={sectionTitle}>Observações</h2>
      {result.notes.length === 0 ? (
        <p>Nenhuma observação.</p>
      ) : (
        <ul className="list-disc pl-5">
          {result.notes.map((note, index) => (
            <li key={index}>{note}</li>
          ))}
        </ul>
      )}

      <h2 className={sectionTitle}>Passo a passo</h2>
      <ol className="list-decimal pl-5">{stepItems(result.steps)}</ol>
    </div>
  );
}
