import { useQuery } from "@tanstack/react-query";
import { useEffect, useId, useState } from "react";
import type { KeyboardEvent, RefObject } from "react";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";

import {
  CUSTOMER_SEARCH_RULES,
  customerSearchTexts,
  customerStatusLabels,
} from "../lib/customer-search-rules";
import { customerSearchQueryOptions } from "../queries/customer-search-query";
import type { TriageCustomer } from "../types/customer-decision";
import type { CustomerReader } from "../types/customer-search";
import { CustomerRadio } from "./customer-radio";
import { SearchIcon } from "./proposal-icons";
import { fieldLabel, secondaryButton, textInput } from "./proposal-styles";

type ContractCustomerSearchProps = {
  apiClient: ApiClient;
  reader: CustomerReader;
  onUnauthorized: () => void;
  chosenId: string | undefined;
  onChoose: (customer: TriageCustomer) => void;
  readOnly: boolean;
  searchRef: RefObject<HTMLInputElement | null>;
};

export function ContractCustomerSearch({
  apiClient,
  reader,
  onUnauthorized,
  chosenId,
  onChoose,
  readOnly,
  searchRef,
}: ContractCustomerSearchProps) {
  const inputId = useId();
  // A group of their own: Tab reaches the results even after a choice.
  const groupName = useId();
  const [typed, setTyped] = useState("");
  const [searched, setSearched] = useState("");
  const { data, error, isFetching, refetch } = useQuery(
    customerSearchQueryOptions(apiClient, reader, searched),
  );

  // The text is searched once typing pauses.
  useEffect(() => {
    const timer = setTimeout(
      () => setSearched(typed.trim()),
      CUSTOMER_SEARCH_RULES.debounceMs,
    );

    return () => clearTimeout(timer);
  }, [typed]);

  // Reported once per failure so the application checks the session again.
  useEffect(() => {
    if (
      error instanceof ApiError &&
      (error.status === 401 || error.status === 403)
    ) {
      onUnauthorized();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [error]);

  // Enter searches at once and never submits the contract form.
  function searchOnEnter(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      setSearched(typed.trim());
    }
  }

  const isTooShort =
    searched.length > 0 && searched.length < CUSTOMER_SEARCH_RULES.minLength;

  return (
    // ".srch": the search, in a gray inset box.
    <div className="border-line bg-proposal-surface-inset rounded-proposal-control mt-2.5 min-w-0 border p-[11px]">
      <label className={`${fieldLabel} mb-1.5`} htmlFor={inputId}>
        {customerSearchTexts.fieldLabel}
      </label>
      <div className="relative">
        <SearchIcon className="text-muted pointer-events-none absolute top-1/2 left-[11px] -translate-y-1/2" />
        <input
          autoComplete="off"
          className={`${textInput} pl-[34px]`}
          id={inputId}
          maxLength={CUSTOMER_SEARCH_RULES.maxLength}
          onChange={(event) => setTyped(event.target.value)}
          onKeyDown={searchOnEnter}
          readOnly={readOnly}
          ref={searchRef}
          type="search"
          value={typed}
        />
      </div>
      <div className="text-ink-soft mt-1.5 text-xs" role="status">
        {isTooShort ? customerSearchTexts.tooShort : null}
        {isFetching ? customerSearchTexts.pending : null}
        {!isFetching && data?.customers.length === 0
          ? customerSearchTexts.none
          : null}
        {error && !isFetching ? (
          <p className="text-proposal-error">{customerSearchTexts.failed}</p>
        ) : null}
      </div>
      {error && !isFetching ? (
        <button
          className={`${secondaryButton} mt-1 py-1 text-sm`}
          onClick={() => void refetch()}
          type="button"
        >
          {customerSearchTexts.retry}
        </button>
      ) : null}
      <div>
        {data && !isFetching
          ? data.customers.map((customer) => (
              <CustomerRadio
                checked={customer.id === chosenId}
                customer={customer}
                groupName={groupName}
                key={customer.id}
                onChoose={onChoose}
              >
                {" "}
                · {customerStatusLabels[customer.status]}
              </CustomerRadio>
            ))
          : null}
      </div>
    </div>
  );
}
