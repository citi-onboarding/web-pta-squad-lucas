import { useId } from "react";

import { formatCnpj } from "../lib/format-cnpj";
import type { TriageResult } from "../types/triage";
import { CardSection } from "./proposal-section";
import {
  choiceControl,
  choiceRow,
  rowLabel,
  stateRow,
  stateWord,
  valueCard,
} from "./proposal-styles";

type Decision = TriageResult["customer"];
type Customer = Decision["options"][number];

// The customer's name over its code and CNPJ.
function CustomerLines({ customer }: { customer: Customer }) {
  return (
    <>
      <strong className="block text-[15px] leading-[1.35] font-bold [overflow-wrap:anywhere]">
        {customer.name}
      </strong>{" "}
      <span className="text-ink-soft mt-0.5 block text-[13px] [overflow-wrap:anywhere]">
        código <span className="tabular-nums">{customer.erpId}</span> · CNPJ{" "}
        <span className="tabular-nums">{formatCnpj(customer.cnpj)}</span>
      </span>
    </>
  );
}

// "Correspondência automática · confirmado pelo CNPJ": what follows the "·"
// is the state at the right; the "·" stays for assistive technology.
function MatchState({
  label,
  state,
  tone,
}: {
  label: string;
  state: string;
  tone: string;
}) {
  return (
    <p className={stateRow}>
      <span className={rowLabel}>{label}</span>
      <span className="sr-only"> · </span>
      <span className={`${stateWord} ${tone}`}>{state}</span>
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
    // The card is the group: its legend is the card's label.
    <fieldset
      className={`${valueCard.attention} min-w-0`}
      data-state="attention"
    >
      <legend className={`${rowLabel} float-left p-0`}>
        Escolha o cliente
      </legend>
      <p className="float-right ml-3">
        <span className="sr-only">Conferência necessária · </span>
        <span className={`${stateWord} text-proposal-attention-ink`}>
          sem correspondência automática
        </span>
      </p>
      <p className="text-ink-soft clear-both pt-1 text-[13px]">
        Uma pessoa deve escolher o cliente entre as opções:
      </p>
      {options.map((option) => (
        <label className={choiceRow} key={option.id}>
          <input
            checked={option.id === chosenId}
            className={choiceControl}
            name={groupName}
            onChange={() => onChoose(option.id)}
            type="radio"
          />
          <span className="min-w-0">
            <CustomerLines customer={option} />
          </span>
        </label>
      ))}
      {/* Present before any choice, so that the change is announced. */}
      <div role="status">
        {chosen ? (
          <div className="border-highlight-line bg-proposal-surface-inset rounded-proposal-control mt-2.5 border border-dashed px-[11px] py-[9px] text-sm">
            <p className="font-bold">Cliente escolhido · seleção manual</p>
            <p className="mt-1">
              <CustomerLines customer={chosen} />
            </p>
            <p className="text-ink-soft mt-1 text-[13px]">
              A escolha vale apenas nesta tela e não foi salva.
            </p>
          </div>
        ) : null}
      </div>
    </fieldset>
  );
}

function CustomerOutcome({
  decision,
  ...choice
}: ChoiceProps & { decision: Decision }) {
  if (decision.outcome === "confirmed" && decision.match) {
    return (
      <div className={valueCard.default} data-state="default">
        <MatchState
          label="Correspondência automática"
          state="confirmado pelo CNPJ"
          tone="text-proposal-success"
        />
        <p className="mt-2">
          <span className="sr-only">Cliente confirmado pelo CNPJ: </span>
          <CustomerLines customer={decision.match} />
        </p>
      </div>
    );
  }

  if (decision.outcome === "needs_choice") {
    return <CustomerChoice options={decision.options} {...choice} />;
  }

  return (
    <div className={valueCard.attention} data-state="attention">
      <p className={stateRow}>
        <span className={rowLabel}>Cliente não encontrado.</span>{" "}
        <span className={`${stateWord} text-proposal-attention-ink`}>
          Sem correspondência
        </span>
      </p>
    </div>
  );
}

// "Cliente": the customer outcome of an order draft, as a section card.
export function OrderCustomer({
  decision,
  ...choice
}: ChoiceProps & { decision: Decision }) {
  return (
    <CardSection index={3} picture="customer" title="Cliente">
      <CustomerOutcome decision={decision} {...choice} />
    </CardSection>
  );
}
