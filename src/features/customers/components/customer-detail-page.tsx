import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "react-router-dom";

import { RequestFailure } from "@/shared/components/request-failure";
import type { ApiClient } from "@/shared/lib/api/create-client";
import { useKeptFailure } from "@/shared/lib/use-kept-failure";

import type { SearchLinkState } from "../lib/search-link-state";
import { seesSellers } from "../lib/sees-sellers";
import { cardTexts, commonTexts } from "../lib/texts";
import { useFailureStatus } from "../lib/use-failure-status";
import { customerCardQueryOptions } from "../queries/customer-card-query";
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

  // An answer or a failure kept from an earlier opening is not shown while
  // asking again.
  const isEarlier = card.isFetching && !card.isFetchedAfterMount;
  const { failure, retrying } = useKeptFailure(customerId, {
    error: isEarlier ? null : card.error,
    isSuccess: card.isSuccess,
    isFetching: card.isFetching,
  });
  const status = useFailureStatus(failure, onSessionRefused);
  const isPending =
    card.isFetching && (!card.isFetchedAfterMount || !card.data || retrying);
  const customer = isPending || card.isError ? undefined : card.data;

  return (
    <main className="mx-auto flex w-full max-w-240 flex-col gap-5 px-4 py-8 sm:px-6">
      <Link
        className="focus-visible:outline-brand-navy self-start text-sm underline underline-offset-3 focus-visible:outline-2 focus-visible:outline-offset-2"
        to={`/clientes${linkState?.search ?? ""}`}
      >
        {cardTexts.backToSearch}
      </Link>

      {isPending ? <p role="status">{cardTexts.pending}</p> : null}

      {/* A malformed ID (400) is, to the person, a customer that is not there. */}
      {failure && (status === 404 || status === 400) ? (
        <p role="alert">{cardTexts.missing}</p>
      ) : failure ? (
        <RequestFailure
          error={failure}
          onRetry={() => void card.refetch()}
          retrying={retrying}
          title={cardTexts.failed}
          refusedText={commonTexts.refusedText}
          {...failureLook}
        />
      ) : null}

      {customer ? (
        <CustomerCardView
          customer={customer}
          showSeller={seesSellers(reader)}
        />
      ) : null}
    </main>
  );
}
