import { useQuery } from "@tanstack/react-query";
import { useEffect, useId, useState } from "react";
import type { KeyboardEvent } from "react";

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
import { CustomerDetails } from "./customer-details";

type ContractCustomerSearchProps = {
  apiClient: ApiClient;
  reader: CustomerReader;
  onUnauthorized: () => void;
  groupName: string;
  chosenId: string | undefined;
  onChoose: (customer: TriageCustomer) => void;
  readOnly: boolean;
  searchRef: (element: HTMLInputElement | null) => void;
};

export function ContractCustomerSearch({
  apiClient,
  reader,
  onUnauthorized,
  groupName,
  chosenId,
  onChoose,
  readOnly,
  searchRef,
}: ContractCustomerSearchProps) {
  const inputId = useId();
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
    <div className="mt-3 min-w-0">
      <label className="font-semibold" htmlFor={inputId}>
        {customerSearchTexts.fieldLabel}
      </label>
      <input
        autoComplete="off"
        className="mt-1 w-full min-w-0 rounded-md border border-zinc-500 bg-white px-3 py-2"
        id={inputId}
        maxLength={CUSTOMER_SEARCH_RULES.maxLength}
        onChange={(event) => setTyped(event.target.value)}
        onKeyDown={searchOnEnter}
        readOnly={readOnly}
        ref={searchRef}
        type="search"
        value={typed}
      />
      <div className="mt-1 text-sm" role="status">
        {isTooShort ? customerSearchTexts.tooShort : null}
        {isFetching ? customerSearchTexts.pending : null}
        {!isFetching && data?.customers.length === 0
          ? customerSearchTexts.none
          : null}
      </div>
      {error && !isFetching ? (
        <div className="mt-1">
          <p className="text-danger text-sm">{customerSearchTexts.failed}</p>
          <button
            className="mt-1 rounded-md border border-zinc-500 px-3 py-1"
            onClick={() => void refetch()}
            type="button"
          >
            {customerSearchTexts.retry}
          </button>
        </div>
      ) : null}
      {data && !isFetching
        ? data.customers.map((customer) => (
            <label className="mt-2 flex items-start gap-2" key={customer.id}>
              <input
                checked={customer.id === chosenId}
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
                <CustomerDetails customer={customer} /> ·{" "}
                {customerStatusLabels[customer.status]}
              </span>
            </label>
          ))
        : null}
    </div>
  );
}
