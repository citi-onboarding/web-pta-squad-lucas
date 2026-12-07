import { useQuery } from "@tanstack/react-query";

import { RequestFailure } from "@/shared/components/request-failure";
import { SectionHeader } from "@/shared/components/section-header";
import type { ApiClient } from "@/shared/lib/api/create-client";
import { useKeptFailure } from "@/shared/lib/use-kept-failure";

import { SEARCH_RULES } from "../lib/search-rules";
import { seesSellers } from "../lib/sees-sellers";
import { commonTexts, countMessage, searchTexts } from "../lib/texts";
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

// A line icon in navy with small amber details.
function SearchEmptyIcon() {
  return (
    <svg
      aria-hidden="true"
      className="text-brand-navy h-10 w-10"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.5"
      viewBox="0 0 48 48"
    >
      <path d="M8 40v-3a7 7 0 0 1 7-7h8M19 24a6 6 0 1 0 0-12 6 6 0 0 0 0 12Z" />
      <circle className="text-brand-amber" cx="33" cy="30" r="7" />
      <path className="text-brand-amber" d="m38.500 35.500 5 5" />
    </svg>
  );
}

export function CustomerSearchPage({
  client,
  reader,
  onSessionRefused,
}: CustomerSearchPageProps) {
  const { typed, setTyped, searched, searchNow } = useSearchText();
  const search = useQuery(customerSearchQueryOptions(client, reader, searched));
  const kept = useKeptFailure(searched, search);
  useFailureStatus(kept.failure, onSessionRefused);

  // A text being erased below the minimum shows the empty state at once,
  // before the address catches up.
  const isShort =
    searched.length < SEARCH_RULES.minLength ||
    typed.trim().length < SEARCH_RULES.minLength;
  const isPending =
    !isShort && search.isFetching && (!search.data || kept.retrying);
  const failure = isShort ? null : kept.failure;
  // Only the answer to the text in the address is shown: rows of an earlier text
  // could be read as matches of the new one. A failed search shows no rows
  // either, so a refused session leaves no customer data on screen.
  const customers =
    !isShort && !search.isError ? search.data?.customers : undefined;

  return (
    <main
      className="mx-auto w-full max-w-5xl min-w-0 px-4 py-8"
      data-surface="tinted"
    >
      <h1 className="text-brand-navy text-3xl font-semibold tracking-tight">
        {searchTexts.title}
      </h1>
      <p className="text-text-secondary mt-1 text-sm">{searchTexts.subtitle}</p>

      <div className="border-border-default bg-surface-card mt-8 overflow-hidden rounded-lg border">
        <SectionHeader
          aside={customers?.length ? countMessage(customers.length) : undefined}
          icon="users"
          title={searchTexts.blockTitle}
        />
        <SearchField onChange={setTyped} onSubmit={searchNow} value={typed} />

        {isShort ? (
          <div className="flex flex-col items-center px-6 py-14 text-center">
            <SearchEmptyIcon />
            <h2 className="text-text-primary mt-4 text-base font-semibold">
              {searchTexts.emptyTitle}
            </h2>
            <p className="text-text-secondary mt-1 text-sm">
              {searchTexts.emptyText}
            </p>
            {searched.length > 0 ? (
              <p className="text-text-muted mt-3 text-xs">{searchTexts.hint}</p>
            ) : null}
          </div>
        ) : null}

        {isPending ? (
          <>
            <p className="sr-only" role="status">
              {searchTexts.pending}
            </p>
            <div
              aria-hidden="true"
              className="animate-pulse motion-reduce:animate-none"
            >
              {[0, 1, 2].map((row) => (
                <div
                  className="border-border-default flex h-[61px] items-center justify-between gap-6 border-b px-4 last:border-b-0"
                  key={row}
                >
                  <div>
                    <div className="bg-surface-track h-4 w-44 rounded" />
                    <div className="bg-surface-track mt-2 h-3 w-16 rounded" />
                  </div>
                  <div className="bg-surface-track h-4 w-32 rounded" />
                  <div className="bg-surface-track h-4 w-24 rounded" />
                  <div className="bg-surface-track h-4 w-16 rounded" />
                </div>
              ))}
            </div>
          </>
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
            {customers.length > 0 ? (
              <CustomerResults
                customers={customers}
                showSeller={seesSellers(reader)}
              />
            ) : (
              <div className="animate-results-in flex flex-col items-center px-6 py-12 text-center motion-reduce:animate-none">
                <SearchEmptyIcon />
                <p className="text-text-primary mt-4 text-base font-semibold">
                  {countMessage(0)}
                </p>
                <p className="text-text-muted mt-1 text-sm">
                  {searchTexts.accentHint}
                </p>
              </div>
            )}
            {customers.length > 0 ? (
              <ResultCount count={customers.length} />
            ) : (
              <p className="sr-only" role="status">
                {countMessage(0)}
              </p>
            )}
          </>
        ) : null}
      </div>
    </main>
  );
}
