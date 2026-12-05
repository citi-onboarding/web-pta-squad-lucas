import { useId } from "react";

import { formatCnpj } from "../lib/format-cnpj";
import type { TriageResult } from "../types/triage";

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

type Customer = TriageResult["customer"]["options"][number];

function CustomerDetails({ customer }: { customer: Customer }) {
  return (
    <>
      <strong>{customer.name}</strong> · código {customer.erpId} · CNPJ{" "}
      {formatCnpj(customer.cnpj)}
    </>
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

export function TriageProposal({
  result,
  ...choice
}: ChoiceProps & { result: TriageResult }) {
  return (
    <div className="mt-6 break-words">
      <p className="text-sm">
        Esta é uma proposta para você conferir. Nada foi salvo.
      </p>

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
      <ol className="list-decimal pl-5">
        {result.steps.map((step, index) => (
          <li key={index}>
            <strong>{stepLabels[step.kind]}</strong>:{" "}
            <span>{step.description}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
