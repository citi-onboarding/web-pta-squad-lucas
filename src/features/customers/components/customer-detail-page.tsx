import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";

import { cardTexts } from "../lib/texts";
import { customerCardQueryOptions } from "../queries/customer-card-query";
import type { CustomerReader } from "../types/customer";
import { CustomerCardView } from "./customer-card-view";
import { SearchFailure } from "./search-failure";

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
  // The results hand over their address, so the way back keeps the search.
  const location = useLocation();
  const search = (location.state as { search?: string } | null)?.search ?? "";
  const card = useQuery(customerCardQueryOptions(client, reader, customerId));
  const status = card.error instanceof ApiError ? card.error.status : undefined;

  useEffect(() => {
    if (status === 401 || status === 403) {
      onSessionRefused();
    }
    // Reported once per failure.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [card.error]);

  // An answer kept from an earlier opening is not shown while asking again.
  const isPending =
    card.isFetching && (!card.isFetchedAfterMount || !card.data);
  const failure = isPending ? null : card.error;
  const customer = isPending || card.isError ? undefined : card.data;

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <Link className="underline" to={`/clientes${search}`}>
        {cardTexts.backToSearch}
      </Link>

      {isPending ? (
        <p className="mt-3" role="status">
          {cardTexts.pending}
        </p>
      ) : null}

      {failure && (status === 404 || status === 400) ? (
        <p className="mt-3" role="alert">
          {cardTexts.missing}
        </p>
      ) : failure ? (
        <SearchFailure
          error={failure}
          onRetry={() => void card.refetch()}
          status={status}
          title={cardTexts.failed}
        />
      ) : null}

      {customer ? (
        <CustomerCardView
          customer={customer}
          showSeller={reader.role !== "SELLER"}
        />
      ) : null}
    </main>
  );
}
