import { useId } from "react";
import type { RefObject } from "react";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { customerOutcomeTexts } from "../lib/proposal-texts";
import type { ContractProposal } from "../types/contract-proposal";
import type { TriageCustomer } from "../types/customer-decision";
import type { CustomerReader } from "../types/customer-search";
import { ContractCustomerSearch } from "./contract-customer-search";
import { CustomerDetails } from "./customer-details";
import { CustomerRadio } from "./customer-radio";
import { FieldErrorText } from "./field-error-text";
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
  searchRef: RefObject<HTMLInputElement | null>;
};

export function ContractCustomerChoice({
  proposal,
  chosen,
  onChoose,
  error,
  readOnly,
  apiClient,
  reader,
  onUnauthorized,
  searchRef,
}: ContractCustomerChoiceProps) {
  const groupName = useId();
  const notesId = useId();
  const errorId = useId();
  const decision = proposal.proposed.customer;
  const proposed =
    decision.outcome === "confirmed" && decision.match
      ? [decision.match]
      : decision.options;
  // A search may find an offered customer again. A radio group holds one
  // checked radio, and it stays on the offered one.
  const isChosenOffered = proposed.some(({ id }) => id === chosen?.id);

  return (
    <fieldset
      aria-describedby={[notesId, error ? errorId : null]
        .filter(Boolean)
        .join(" ")}
      className="min-w-0"
    >
      <legend className="font-semibold">Cliente</legend>
      <p>{customerOutcomeTexts[decision.outcome]}</p>
      {proposed.map((customer) => (
        <CustomerRadio
          checked={customer.id === chosen?.id}
          customer={customer}
          groupName={groupName}
          invalid={Boolean(error)}
          key={customer.id}
          onChoose={onChoose}
        />
      ))}
      <ContractCustomerSearch
        apiClient={apiClient}
        chosenId={isChosenOffered ? undefined : chosen?.id}
        groupName={groupName}
        onChoose={onChoose}
        onUnauthorized={onUnauthorized}
        readOnly={readOnly}
        reader={reader}
        searchRef={searchRef}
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
      <FieldErrorText id={errorId} message={error} />
    </fieldset>
  );
}
