import { useId } from "react";

import type { ApiClient } from "@/shared/lib/api/create-client";

import type { ContractProposal } from "../types/contract-proposal";
import type { TriageCustomer } from "../types/customer-decision";
import type { CustomerReader } from "../types/customer-search";
import { ContractCustomerSearch } from "./contract-customer-search";
import { CustomerDetails } from "./customer-details";
import { ProposalFieldNotes } from "./proposal-field-notes";

type ContractCustomerChoiceProps = {
  proposal: ContractProposal;
  chosen: TriageCustomer | null;
  onChoose: (customer: TriageCustomer) => void;
  error: string | undefined;
  readOnly: boolean;
  apiClient: ApiClient;
  reader: CustomerReader;
  onUnauthorized: () => void;
  fieldsetRef: (element: HTMLFieldSetElement | null) => void;
};

const outcomeTexts = {
  confirmed: "Confirmado pelo CNPJ do contratante.",
  needs_choice: "Escolha o cliente entre as opções ou busque outro.",
  not_found: "Nenhum cliente encontrado para o contratante.",
} as const;

export function ContractCustomerChoice({
  proposal,
  chosen,
  onChoose,
  error,
  readOnly,
  apiClient,
  reader,
  onUnauthorized,
  fieldsetRef,
}: ContractCustomerChoiceProps) {
  const groupName = useId();
  const notesId = useId();
  const errorId = useId();
  const decision = proposal.proposed.customer;
  const proposed =
    decision.outcome === "confirmed" && decision.match
      ? [decision.match]
      : decision.options;

  return (
    <fieldset
      aria-describedby={[notesId, error ? errorId : null]
        .filter(Boolean)
        .join(" ")}
      className="min-w-0"
      ref={fieldsetRef}
    >
      <legend className="font-semibold">Cliente</legend>
      <p>{outcomeTexts[decision.outcome]}</p>
      {proposed.map((customer) => (
        <label className="mt-2 flex items-start gap-2" key={customer.id}>
          <input
            aria-invalid={error ? true : undefined}
            checked={customer.id === chosen?.id}
            className="mt-1"
            name={groupName}
            onChange={() => {
              if (!readOnly) {
                onChoose(customer);
              }
            }}
            type="radio"
          />
          <span className="min-w-0">
            <CustomerDetails customer={customer} />
          </span>
        </label>
      ))}
      <ContractCustomerSearch
        apiClient={apiClient}
        chosenId={chosen?.id}
        groupName={groupName}
        onChoose={onChoose}
        onUnauthorized={onUnauthorized}
        readOnly={readOnly}
        reader={reader}
        searchRef={() => {}}
      />
      {/* Present before any choice, so that the change is announced. */}
      <div className="mt-3" role="status">
        {chosen ? (
          <>
            <p className="font-semibold">Cliente escolhido</p>
            <p>
              <CustomerDetails customer={chosen} />
            </p>
          </>
        ) : null}
      </div>
      <div id={notesId}>
        <ProposalFieldNotes field="customer" proposal={proposal} />
      </div>
      {error ? (
        <p
          className="text-danger bg-danger-soft mt-1 rounded-md px-2 py-1 text-sm"
          id={errorId}
        >
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
