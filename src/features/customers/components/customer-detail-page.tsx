import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "react-router-dom";

import { RequestFailure } from "@/shared/components/request-failure";
import type { ApiClient } from "@/shared/lib/api/create-client";
import { useKeptFailure } from "@/shared/lib/use-kept-failure";

import type { SearchLinkState } from "../lib/search-link-state";
import { refreshFailureMessage } from "../lib/refresh-failure";
import { seesSellers } from "../lib/sees-sellers";
import { cardTexts, commonTexts } from "../lib/texts";
import { useFailureStatus } from "../lib/use-failure-status";
import { customerCardQueryOptions } from "../queries/customer-card-query";
import { useCustomerRefresh } from "../queries/use-customer-refresh";
import type { CustomerReader } from "../types/customer";
import { CustomerCardView } from "./customer-card-view";
import { failureLook } from "./failure-look";

type CustomerDetailPageProps = {
  client: ApiClient;
  customerId: string;
  reader: CustomerReader;
  onSessionRefused: () => void;
};

export function CustomerDetailPage({
  client,
  customerId,
  reader,
  onSessionRefused,
}: CustomerDetailPageProps) {
  const linkState = useLocation().state as SearchLinkState | null;
  const card = useQuery(customerCardQueryOptions(client, reader, customerId));
  const refresh = useCustomerRefresh(client, reader, customerId);

  // An answer or a failure kept from an earlier opening is not shown while
  // asking again.
  const isEarlier = card.isFetching && !card.isFetchedAfterMount;
  const { failure, retrying } = useKeptFailure(customerId, {
    error: isEarlier ? null : card.error,
    isSuccess: card.isSuccess,
    isFetching: card.isFetching,
  });
  // A refused refresh is the failure of the card: the session is checked again
  // and no customer data stays on screen.
  const shownFailure = refresh.refusal ?? failure;
  const status = useFailureStatus(shownFailure, onSessionRefused);
  const isPending =
    card.isFetching && (!card.isFetchedAfterMount || !card.data || retrying);
  const customer =
    isPending || card.isError || refresh.refusal ? undefined : card.data;
  const refreshState = {
    pending: refresh.isPending,
    message:
      refresh.failure && customer
        ? refreshFailureMessage(refresh.failure, customer.erpRefreshedAt)
        : null,
    onRefresh: refresh.refresh,
  };

  return (
    <main
      className="mx-auto flex w-full max-w-5xl min-w-0 flex-col gap-6 px-4 py-8"
      data-surface="tinted"
    >
      <Link
        className="text-text-secondary hover:text-brand-navy hover:bg-surface-hover focus-visible:outline-brand-navy -ml-2 inline-flex items-center gap-1.5 self-start rounded-md px-2 py-1 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 motion-reduce:transition-none"
        to={`/clientes${linkState?.search ?? ""}`}
      >
        <svg
          aria-hidden="true"
          className="h-4 w-4"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.75"
          viewBox="0 0 24 24"
        >
          <path d="m12 19-7-7 7-7M19 12H5" />
        </svg>
        {cardTexts.backToSearch}
      </Link>

      {isPending ? (
        <>
          <p className="sr-only" role="status">
            {cardTexts.pending}
          </p>
          <div
            aria-hidden="true"
            className="flex animate-pulse flex-col gap-6 motion-reduce:animate-none"
          >
            <div className="bg-surface-institutional h-[88px] rounded-lg" />
            <div className="border-border-default bg-surface-card overflow-hidden rounded-lg border">
              <div className="bg-surface-institutional h-[50px]" />
              <div className="grid grid-cols-2 gap-4 p-5 lg:grid-cols-4">
                {[0, 1, 2, 3].map((tile) => (
                  <div key={tile}>
                    <div className="bg-surface-track h-4 w-24 rounded" />
                    <div className="bg-surface-track mt-3 h-7 w-32 rounded" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      ) : null}

      {/* A malformed ID (400) is, to the person, a customer that is not there. */}
      {shownFailure && (status === 404 || status === 400) ? (
        <p
          className="border-border-default text-text-secondary bg-surface-card rounded-lg border p-6 text-sm"
          role="alert"
        >
          {cardTexts.missing}
        </p>
      ) : shownFailure ? (
        <div className="border-border-default bg-surface-card overflow-hidden rounded-lg border">
          <RequestFailure
            error={shownFailure}
            onRetry={() => {
              refresh.reset();
              void card.refetch();
            }}
            retrying={refresh.refusal ? card.isFetching : retrying}
            title={cardTexts.failed}
            refusedText={commonTexts.refusedText}
            {...failureLook}
          />
        </div>
      ) : null}

      {customer ? (
        <CustomerCardView
          customer={customer}
          showSeller={seesSellers(reader)}
          refresh={refreshState}
        />
      ) : null}
    </main>
  );
}
