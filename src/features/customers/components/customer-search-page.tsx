import { useQuery } from "@tanstack/react-query";

import { RequestFailure } from "@/shared/components/request-failure";
import type { ApiClient } from "@/shared/lib/api/create-client";
import { useKeptFailure } from "@/shared/lib/use-kept-failure";

import { SEARCH_RULES } from "../lib/search-rules";
import { seesSellers } from "../lib/sees-sellers";
import { commonTexts, searchTexts } from "../lib/texts";
import { useFailureStatus } from "../lib/use-failure-status";
import { useSearchText } from "../lib/use-search-text";
import { customerSearchQueryOptions } from "../queries/customer-search-query";
import type { CustomerReader } from "../types/customer";
import { CustomerResults } from "./customer-results";
import { failureLook } from "./failure-look";
import { ResultCount } from "./result-count";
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
  const kept = useKeptFailure(searched, search);
  useFailureStatus(kept.failure, onSessionRefused);

  const isShort = searched.length < SEARCH_RULES.minLength;
  const isPending =
    !isShort && search.isFetching && (!search.data || kept.retrying);
  const failure = isShort ? null : kept.failure;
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
        <RequestFailure
          title={searchTexts.failed}
          error={failure}
          onRetry={() => void search.refetch()}
          retrying={kept.retrying}
          refusedText={commonTexts.refusedText}
          {...failureLook}
        />
      ) : null}

      {customers ? (
        <>
          <ResultCount count={customers.length} />
          {customers.length > 0 ? (
            <CustomerResults
              customers={customers}
              showSeller={seesSellers(reader)}
            />
          ) : null}
        </>
      ) : null}
    </main>
  );
}
