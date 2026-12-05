import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";

import { SEARCH_RULES } from "../lib/search-rules";
import { searchTexts } from "../lib/texts";
import { useSearchText } from "../lib/use-search-text";
import { customerSearchQueryOptions } from "../queries/customer-search-query";
import type { CustomerReader } from "../types/customer";
import { CustomerResults } from "./customer-results";
import { ResultCount } from "./result-count";
import { SearchFailure } from "./search-failure";
import { SearchField } from "./search-field";

type CustomerSearchPageProps = {
  client: ApiClient;
  reader: CustomerReader;
  onSessionRefused: () => void;
};

export function CustomerSearchPage({
  client,
  reader,
  onSessionRefused,
}: CustomerSearchPageProps) {
  const { typed, setTyped, searched, searchNow } = useSearchText();
  const search = useQuery(customerSearchQueryOptions(client, reader, searched));
  const status =
    search.error instanceof ApiError ? search.error.status : undefined;

  useEffect(() => {
    if (status === 401 || status === 403) {
      onSessionRefused();
    }
    // Reported once per failure.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search.error]);

  const isShort = searched.length < SEARCH_RULES.minLength;
  const isPending = !isShort && search.isFetching && !search.data;
  const failure = !isShort && !isPending ? search.error : null;
  // Only the answer to the text in the address is shown: rows of an earlier text
  // could be read as matches of the new one. A failed search shows no rows
  // either, so a refused session leaves no customer data on screen.
  const customers =
    !isShort && !search.isError ? search.data?.customers : undefined;

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8">
      <h1 className="text-2xl font-semibold">{searchTexts.title}</h1>

      <SearchField onChange={setTyped} onSubmit={searchNow} value={typed} />

      {isShort ? <p className="mt-3 text-sm">{searchTexts.hint}</p> : null}

      {isPending ? (
        <p className="mt-3" role="status">
          {searchTexts.pending}
        </p>
      ) : null}

      {failure ? (
        <SearchFailure
          error={failure}
          onRetry={() => void search.refetch()}
          status={status}
        />
      ) : null}

      {customers ? (
        <>
          <ResultCount count={customers.length} />
          {customers.length > 0 ? (
            <CustomerResults
              customers={customers}
              showSeller={reader.role !== "SELLER"}
            />
          ) : null}
        </>
      ) : null}
    </main>
  );
}
