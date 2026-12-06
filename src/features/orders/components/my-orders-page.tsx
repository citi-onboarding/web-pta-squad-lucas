import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";

import { RequestFailure } from "@/shared/components/request-failure";
import type { ApiClient } from "@/shared/lib/api/create-client";
import { useKeptFailure } from "@/shared/lib/use-kept-failure";

import { customerOptions } from "../lib/customer-options";
import { isSessionRefusal } from "../lib/failures";
import { filterParams, readFilters } from "../lib/order-filters";
import { countText, listTexts } from "../lib/tracked-order-texts";
import { useReportSessionRefusal } from "../lib/use-report-session-refusal";
import {
  loadedCustomers,
  trackedOrdersQueryOptions,
} from "../queries/tracked-order-queries";
import type { DraftActor } from "../types/order";
import type { TrackedOrderFilters } from "../types/tracked-order";
import { ClearFiltersButton, OrderFilters } from "./order-filters";
import { OrderRow } from "./order-row";
import { button, failure as failureTone, muted } from "./styles";

type MyOrdersPageProps = {
  actor: Pick<DraftActor, "id" | "role">;
  client: ApiClient;
  onSessionRefused: () => void;
};

export function MyOrdersPage({
  actor,
  client,
  onSessionRefused,
}: MyOrdersPageProps) {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = readFilters(searchParams);
  const hasFilters = Boolean(filters.customerId ?? filters.status);
  const list = useInfiniteQuery(
    trackedOrdersQueryOptions(client, actor, filters),
  );
  const orders = list.data?.pages.flatMap((page) => page.orders);
  const firstPage = useKeptFailure(
    `${filters.customerId ?? ""}:${filters.status ?? ""}`,
    {
      error: orders ? null : list.error,
      isSuccess: orders !== undefined,
      isFetching: list.isFetching,
    },
  );
  const nextPageError = list.isFetchNextPageError ? list.error : null;
  const options = customerOptions(
    loadedCustomers(queryClient, actor),
    filters.customerId,
  );
  useReportSessionRefusal(list.error, onSessionRefused);

  // Each change starts the list again from its first page.
  function changeFilters(next: TrackedOrderFilters) {
    setSearchParams(filterParams(next), { replace: true });
  }

  return (
    <div>
      <header className="bg-foreground text-background rounded-md px-4 py-5">
        <h1 className="text-2xl font-semibold">{listTexts.title}</h1>
        <p className="mt-1 text-sm">{listTexts.subtitle}</p>
      </header>

      <OrderFilters
        customers={options}
        filters={filters}
        onChange={changeFilters}
      />

      <section className="mt-4">
        {list.error && isSessionRefusal(list.error) ? (
          // No order is shown once the session is refused, a next page included.
          <RequestFailure
            buttonClassName={button}
            className={failureTone}
            error={list.error}
            onRetry={() => void list.refetch()}
            retrying={list.isFetching}
            title={listTexts.loadFailed}
          />
        ) : orders ? (
          <>
            {orders.length === 0 ? (
              hasFilters ? (
                <div>
                  <p>{listTexts.noMatches}</p>
                  <div className="mt-2">
                    <ClearFiltersButton onClear={() => changeFilters({})} />
                  </div>
                </div>
              ) : (
                <p>{listTexts.noOrders}</p>
              )
            ) : (
              <>
                <ul className="flex flex-col gap-2">
                  {orders.map((order) => (
                    <OrderRow key={order.id} order={order} />
                  ))}
                </ul>
                <p className={`${muted} mt-3`} role="status">
                  {countText(orders.length, !list.hasNextPage)}
                </p>
              </>
            )}
            {nextPageError ? (
              <RequestFailure
                buttonClassName={button}
                className={failureTone}
                error={nextPageError}
                onRetry={() => void list.fetchNextPage()}
                retrying={list.isFetchingNextPage}
                title={listTexts.nextPageFailed}
              />
            ) : list.hasNextPage ? (
              <button
                className={`${button} mt-3`}
                disabled={list.isFetchingNextPage}
                onClick={() => {
                  if (!list.isFetchingNextPage) {
                    void list.fetchNextPage();
                  }
                }}
                type="button"
              >
                {listTexts.loadMore}
              </button>
            ) : null}
            {list.isFetchingNextPage && !nextPageError ? (
              <p className={`${muted} mt-2`} role="status">
                {listTexts.loadingMore}
              </p>
            ) : null}
          </>
        ) : firstPage.failure ? (
          <RequestFailure
            buttonClassName={button}
            className={failureTone}
            error={firstPage.failure}
            onRetry={() => void list.refetch()}
            retrying={firstPage.retrying}
            title={listTexts.loadFailed}
          />
        ) : (
          <p className={muted} role="status">
            {listTexts.loading}
          </p>
        )}
      </section>
    </div>
  );
}
