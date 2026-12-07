import { useId } from "react";
import type { CSSProperties, RefObject } from "react";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { valueState } from "../lib/proposal-marks";
import type { ValueSource } from "../lib/proposal-marks";
import { notesDescription } from "../lib/field-notes";
import { customerOutcomeTexts } from "../lib/proposal-texts";
import type { ContractProposal } from "../types/contract-proposal";
import type { TriageCustomer } from "../types/customer-decision";
import type { CustomerReader } from "../types/customer-search";
import { ContractCustomerSearch } from "./contract-customer-search";
import { CustomerDetails } from "./customer-details";
import { CustomerRadio } from "./customer-radio";
import { FieldErrorText } from "./field-error-text";
import { ProposalFieldNotes } from "./proposal-field-notes";
import { SectionBar, sectionBody, sectionCard } from "./proposal-section";
import { entrance, valueCard } from "./proposal-styles";
import { ProposalValueMarks } from "./proposal-value-marks";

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
  // The marks of the customer.
  source: ValueSource | null;
  attention: boolean;
  changed: boolean;
  // Its place in the entrance, after the summary.
  staggerIndex: number;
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
  source,
  attention,
  changed,
  staggerIndex,
}: ContractCustomerChoiceProps) {
  const groupName = useId();
  const notesId = useId();
  const errorId = useId();
  const decision = proposal.proposed.customer;
  const proposed =
    decision.outcome === "confirmed" && decision.match
      ? [decision.match]
      : decision.options;
  const state = valueState({ error: Boolean(error), changed, attention });

  return (
    // The section of the customer is its group: the title bar is the legend.
    <fieldset
      aria-describedby={[notesDescription(notesId), error ? errorId : null]
        .filter(Boolean)
        .join(" ")}
      className={`${sectionCard} ${entrance}`}
      data-proposal-section="customer"
      style={{ "--proposal-stagger-index": staggerIndex } as CSSProperties}
    >
      <legend className="float-left w-full p-0">
        <SectionBar section="customer">
          <span className="min-w-0 flex-1 text-[14.5px] leading-[1.25] font-bold text-white">
            Cliente
          </span>
        </SectionBar>
      </legend>
      <div className={`${sectionBody} clear-both`}>
        <div className={valueCard[state]} data-state={state}>
          <ProposalValueMarks
            attention={attention}
            changed={changed}
            source={source}
          />
          <p className="text-sm">{customerOutcomeTexts[decision.outcome]}</p>
          <div className="clear-both">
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
          </div>
          {/* Present before any choice, so that the change is announced. */}
          <div role="status">
            {chosen ? (
              <div className="border-highlight-line bg-proposal-surface-inset rounded-proposal-control mt-2.5 border border-dashed px-[11px] py-[9px] text-sm">
                <p className="font-bold">Cliente escolhido</p>
                <p className="mt-0.5 [overflow-wrap:anywhere]">
                  <CustomerDetails customer={chosen} monoDigits />
                </p>
              </div>
            ) : null}
          </div>
          <ProposalFieldNotes
            field="customer"
            id={notesId}
            proposal={proposal}
          />
          <FieldErrorText id={errorId} message={error} />
          <ContractCustomerSearch
            apiClient={apiClient}
            chosenId={chosen?.id}
            onChoose={onChoose}
            onUnauthorized={onUnauthorized}
            readOnly={readOnly}
            reader={reader}
            searchRef={searchRef}
          />
        </div>
      </div>
    </fieldset>
  );
}
