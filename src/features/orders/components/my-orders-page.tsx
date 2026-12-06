import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { useId } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { z } from "zod";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { customerOptions } from "../lib/customer-options";
import { isSessionRefusal } from "../lib/failures";
import { formatCents } from "../lib/format";
import { formatDateTime } from "../lib/format-date-time";
import { orderStatusLabels } from "../lib/order-status-labels";
import { useKeptFailure } from "../lib/use-kept-failure";
import { useReportSessionRefusal } from "../lib/use-report-session-refusal";
import {
  loadedCustomers,
  trackedOrdersQueryOptions,
} from "../queries/tracked-order-queries";
import { orderStatusSchema } from "../types/order";
import type { DraftActor } from "../types/order";
import type {
  TrackedOrderFilters,
  TrackedOrderList,
} from "../types/tracked-order";
import { RequestFailure } from "./request-failure";
import { button, card, input, muted } from "./styles";

type TrackedSummary = TrackedOrderList["orders"][number];

type MyOrdersPageProps = {
  actor: Pick<DraftActor, "id" | "role">;
  client: ApiClient;
  onSessionRefused: () => void;
};

const customerIdSchema = z.uuid();

// A value that is not valid is treated as no filter and never sent.
function readFilters(params: URLSearchParams): TrackedOrderFilters {
  const customerId = customerIdSchema.safeParse(params.get("customerId")).data;
  const status = orderStatusSchema.safeParse(params.get("status")).data;

  return {
    ...(customerId && { customerId }),
    ...(status && { status }),
  };
}

function filterParams({ customerId, status }: TrackedOrderFilters) {
  const params = new URLSearchParams();

  if (customerId) {
    params.set("customerId", customerId);
  }

  if (status) {
    params.set("status", status);
  }

  return params;
}

function countText(count: number, isLast: boolean) {
  const shown =
    count === 1 ? "Mostrando 1 pedido" : `Mostrando ${count} pedidos`;

  return isLast ? `${shown}. Não há mais pedidos.` : shown;
}

function OrderRow({ order }: { order: TrackedSummary }) {
  return (
    <li>
      <Link
        className={`${card} grid gap-1 sm:grid-cols-2`}
        to={`/pedidos/${order.id}`}
      >
        <span className="font-semibold">{order.customer.name}</span>
        <span className={muted}>{`Cliente ${order.customer.erpId}`}</span>
        <span>
          <span className="inline-block rounded-full border border-current px-3 py-0.5 text-sm font-medium">
            {orderStatusLabels[order.status]}
          </span>
        </span>
        <span>{formatDateTime(order.createdAt)}</span>
        <span>
          {order.erpOrderNumber === null
            ? "Sem número no ERP"
            : `Nº no ERP ${order.erpOrderNumber}`}
        </span>
        <span className="font-semibold">{formatCents(order.totalCents)}</span>
      </Link>
    </li>
  );
}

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
  const customerFieldId = useId();
  const customerNoteId = useId();
  const statusFieldId = useId();

  useReportSessionRefusal(list.error, onSessionRefused);

  // Each change starts the list again from its first page.
  function changeFilters(next: TrackedOrderFilters) {
    setSearchParams(filterParams(next), { replace: true });
  }

  const clearFilters = (
    <button className={button} onClick={() => changeFilters({})} type="button">
      Limpar filtros
    </button>
  );

  return (
    <div>
      <header className="bg-foreground text-background rounded-md px-4 py-5">
        <h1 className="text-2xl font-semibold">Meus pedidos</h1>
        <p className="mt-1 text-sm">
          Acompanhe os pedidos que você criou, do mais novo ao mais antigo.
        </p>
      </header>

      <form
        className="mt-4 flex flex-wrap items-end gap-3"
        onSubmit={(event) => event.preventDefault()}
      >
        <div className="flex flex-col gap-1">
          <label htmlFor={customerFieldId}>Cliente</label>
          <select
            aria-describedby={customerNoteId}
            className={input}
            id={customerFieldId}
            onChange={(event) =>
              changeFilters({
                ...filters,
                customerId: customerIdSchema.safeParse(event.target.value).data,
              })
            }
            value={filters.customerId ?? ""}
          >
            <option value="">Todos os clientes</option>
            {options.map((option) => (
              <option key={option.id} value={option.id}>
                {option.name}
              </option>
            ))}
          </select>
          <p className={muted} id={customerNoteId}>
            O menu mostra os clientes dos pedidos já carregados.
          </p>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor={statusFieldId}>Status</label>
          <select
            className={input}
            id={statusFieldId}
            onChange={(event) =>
              changeFilters({
                ...filters,
                status: orderStatusSchema.safeParse(event.target.value).data,
              })
            }
            value={filters.status ?? ""}
          >
            <option value="">Todos os status</option>
            {Object.entries(orderStatusLabels).map(([status, label]) => (
              <option key={status} value={status}>
                {label}
              </option>
            ))}
          </select>
        </div>
        {clearFilters}
      </form>

      <section className="mt-4">
        {list.error && isSessionRefusal(list.error) ? (
          // No order is shown once the session is refused, a next page included.
          <RequestFailure
            error={list.error}
            onRetry={() => void list.refetch()}
            retrying={list.isFetching}
            title="Não foi possível carregar os pedidos."
          />
        ) : orders ? (
          <>
            {orders.length === 0 ? (
              hasFilters ? (
                <div>
                  <p>Nenhum pedido encontrado com esses filtros.</p>
                  <div className="mt-2">{clearFilters}</div>
                </div>
              ) : (
                <p>Você ainda não criou nenhum pedido.</p>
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
                error={nextPageError}
                onRetry={() => void list.fetchNextPage()}
                retrying={list.isFetchingNextPage}
                title="Não foi possível carregar mais pedidos."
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
                Carregar mais
              </button>
            ) : null}
            {list.isFetchingNextPage && !nextPageError ? (
              <p className={`${muted} mt-2`} role="status">
                Carregando mais pedidos…
              </p>
            ) : null}
          </>
        ) : firstPage.failure ? (
          <RequestFailure
            error={firstPage.failure}
            onRetry={() => void list.refetch()}
            retrying={firstPage.retrying}
            title="Não foi possível carregar os pedidos."
          />
        ) : (
          <p className={muted} role="status">
            Carregando pedidos…
          </p>
        )}
      </section>
    </div>
  );
}
