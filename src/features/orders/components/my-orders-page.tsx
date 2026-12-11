import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { useId } from "react";
import { useSearchParams } from "react-router-dom";

import { ExportLink } from "@/shared/components/export-link";
import { RequestFailure } from "@/shared/components/request-failure";
import { SectionHeader } from "@/shared/components/section-header";
import type { ApiClient } from "@/shared/lib/api/create-client";
import { useKeptFailure } from "@/shared/lib/use-kept-failure";

import { trackedOrdersExportUrl } from "../api/tracked-order-endpoints";
import { customerOptions, sellerOptions } from "../lib/customer-options";
import { isSessionRefusal } from "../lib/failures";
import { filterParams, readFilters } from "../lib/order-filters";
import {
  countText,
  listTexts,
  orderColumnTitles,
  orderColumnTitlesWithSeller,
} from "../lib/tracked-order-texts";
import { useReportSessionRefusal } from "../lib/use-report-session-refusal";
import {
  loadedCustomers,
  loadedSellers,
  trackedOrdersQueryOptions,
} from "../queries/tracked-order-queries";
import type { DraftActor } from "../types/order";
import type { TrackedOrderFilters } from "../types/tracked-order";
import { Spinner } from "./notice";
import { ClearFiltersButton, OrderFilters } from "./order-filters";
import { OrderRow } from "./order-row";
import { compactButton, failureBox, head, muted, panel, title } from "./styles";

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
  const titleId = useId();
  const [searchParams, setSearchParams] = useSearchParams();
  const showAllSellers = actor.role === "MANAGER" || actor.role === "FINANCE";
  const pageTitle = showAllSellers ? listTexts.allTitle : listTexts.title;
  const pageSubtitle = showAllSellers
    ? listTexts.allSubtitle
    : listTexts.subtitle;
  const emptyText = showAllSellers ? listTexts.noAllOrders : listTexts.noOrders;
  const columns = showAllSellers
    ? orderColumnTitlesWithSeller
    : orderColumnTitles;
  const filters = readFilters(searchParams);
  const hasFilters = Boolean(
    filters.customerId ?? filters.sellerId ?? filters.status,
  );
  const list = useInfiniteQuery(
    trackedOrdersQueryOptions(client, actor, filters),
  );
  const orders = list.data?.pages.flatMap((page) => page.orders);
  const firstPage = useKeptFailure(
    `${filters.customerId ?? ""}:${filters.sellerId ?? ""}:${filters.status ?? ""}`,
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
  const sellerFilterOptions = showAllSellers
    ? sellerOptions(loadedSellers(queryClient, actor), filters.sellerId)
    : undefined;
  useReportSessionRefusal(list.error, onSessionRefused);

  // Each change starts the list again from its first page.
  function changeFilters(next: TrackedOrderFilters) {
    setSearchParams(filterParams(next), { replace: true });
  }

  const shownTotal = orders && !list.hasNextPage ? orders.length : null;
  // Rows are on screen: there are orders and the session was not refused.
  const showsRows =
    Boolean(orders?.length) && !(list.error && isSessionRefusal(list.error));

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className={title}>{pageTitle}</h1>
        <p className="text-text-secondary mt-1 text-sm">{pageSubtitle}</p>
      </div>

      <section aria-labelledby={titleId} className={panel}>
        <SectionHeader
          action={
            showsRows ? (
              <ExportLink href={trackedOrdersExportUrl(filters)} />
            ) : undefined
          }
          aside={
            shownTotal === null
              ? undefined
              : shownTotal === 1
                ? "1 pedido"
                : `${shownTotal} pedidos`
          }
          icon="shoppingCart"
          title={showAllSellers ? "Lista de pedidos" : "Pedidos"}
          titleId={titleId}
        />

        <OrderFilters
          customers={options}
          filters={filters}
          onChange={changeFilters}
          sellers={sellerFilterOptions}
        />

        {list.error && isSessionRefusal(list.error) ? (
          // No order is shown once the session is refused, a next page included.
          <div className="px-4 pb-4">
            <RequestFailure
              buttonClassName={compactButton}
              className={failureBox}
              error={list.error}
              onRetry={() => void list.refetch()}
              retrying={list.isFetching}
              title={listTexts.loadFailed}
            />
          </div>
        ) : orders ? (
          <>
            {orders.length === 0 ? (
              <div className="animate-results-in px-4 py-10 text-center motion-reduce:animate-none">
                {hasFilters ? (
                  <>
                    <p className="text-text-primary text-sm font-semibold">
                      {listTexts.noMatches}
                    </p>
                    <div className="mt-3">
                      <ClearFiltersButton onClear={() => changeFilters({})} />
                    </div>
                  </>
                ) : (
                  <>
                    <p className="text-text-primary text-sm font-semibold">
                      {emptyText}
                    </p>
                    <p className="text-text-muted mt-1 text-sm">
                      Os pedidos montados na ficha do cliente aparecem aqui.
                    </p>
                  </>
                )}
              </div>
            ) : (
              <div
                aria-label="Tabela de pedidos"
                className="animate-results-in focus-visible:outline-focus relative overflow-x-auto focus-visible:outline-2 focus-visible:-outline-offset-2 motion-reduce:animate-none"
                role="region"
                tabIndex={0}
              >
                <table className="w-full min-w-3xl text-left text-sm">
                  <caption className="sr-only">{pageTitle}</caption>
                  <thead className="border-border-default bg-surface-table-head text-text-secondary border-b text-xs">
                    <tr>
                      {columns.map((column) => (
                        <th
                          className={
                            column === "Total" ? `${head} text-right` : head
                          }
                          key={column}
                          scope="col"
                        >
                          {column}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((order) => (
                      <OrderRow
                        key={order.id}
                        order={order}
                        showSeller={showAllSellers}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {orders.length > 0 || nextPageError || list.hasNextPage ? (
              <div className="border-border-default flex flex-col gap-3 border-t px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                {orders.length > 0 ? (
                  <p className={muted} role="status">
                    {list.isFetchingNextPage && !nextPageError
                      ? listTexts.loadingMore
                      : countText(orders.length, !list.hasNextPage)}
                  </p>
                ) : null}
                {nextPageError ? (
                  <RequestFailure
                    buttonClassName={compactButton}
                    className={failureBox}
                    error={nextPageError}
                    onRetry={() => void list.fetchNextPage()}
                    retrying={list.isFetchingNextPage}
                    title={listTexts.nextPageFailed}
                  />
                ) : list.hasNextPage ? (
                  <button
                    disabled={list.isFetchingNextPage}
                    className={compactButton}
                    onClick={() => {
                      if (!list.isFetchingNextPage) {
                        void list.fetchNextPage();
                      }
                    }}
                    type="button"
                  >
                    {list.isFetchingNextPage ? <Spinner /> : null}
                    {listTexts.loadMore}
                  </button>
                ) : null}
              </div>
            ) : null}
          </>
        ) : firstPage.failure ? (
          <div className="px-4 pb-4">
            <RequestFailure
              buttonClassName={compactButton}
              className={failureBox}
              error={firstPage.failure}
              onRetry={() => void list.refetch()}
              retrying={firstPage.retrying}
              title={listTexts.loadFailed}
            />
          </div>
        ) : (
          <>
            <p className="sr-only" role="status">
              {listTexts.loading}
            </p>
            <div
              aria-hidden="true"
              className="animate-pulse motion-reduce:animate-none"
            >
              <div className="bg-surface-table-head h-9" />
              {[0, 1, 2, 3].map((row) => (
                <div
                  className="border-border-default flex h-[61px] items-center gap-6 border-t px-4"
                  key={row}
                >
                  <div className="bg-surface-track h-4 w-24 rounded" />
                  <div className="bg-surface-track h-4 w-48 rounded" />
                  <div className="bg-surface-track h-4 w-28 rounded" />
                  <div className="bg-surface-track ml-auto h-4 w-20 rounded" />
                </div>
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
