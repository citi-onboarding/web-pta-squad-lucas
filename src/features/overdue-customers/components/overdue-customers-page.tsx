import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Fragment, useEffect, useState } from "react";

import { MetricGroupSkeleton } from "@/shared/components/metric-group-skeleton";
import { MetricGroup } from "@/shared/components/metric-group";
import { SearchField } from "@/shared/components/search-field";
import { SectionHeader } from "@/shared/components/section-header";
import { selectClass } from "@/shared/components/toolbar-controls";
import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";
import { formatCents } from "@/shared/lib/format-cents";
import { getFailureReason } from "@/shared/lib/get-failure-reason";

import { formatDueDate } from "../lib/format-due-date";
import { overdueCustomersQueryOptions } from "../queries/overdue-customers-query";
import type { OverdueCustomer } from "../types/overdue-customer";

type OverdueCustomersPageProps = {
  client: ApiClient;
  onUnauthorized: () => void;
};

function delayDotClass(daysLate: number): string {
  return daysLate >= 25 ? "bg-danger" : "bg-warning";
}

// The server answers from the longest delay to the shortest, the default here.
const sortOptions = {
  delay: "Maior atraso",
  lowestDelay: "Menor atraso",
  highestAmount: "Maior valor",
  lowestAmount: "Menor valor",
};

type SortOrder = keyof typeof sortOptions;

function sortCustomers(items: OverdueCustomer[], order: SortOrder) {
  if (order === "delay") return items;
  // The reverse of the server order is the shortest delay first.
  if (order === "lowestDelay") return [...items].reverse();

  const direction = order === "highestAmount" ? -1 : 1;

  return [...items].sort(
    (first, second) => (first.overdueCents - second.overdueCents) * direction,
  );
}

function matchesCustomerQuery(
  entry: OverdueCustomer,
  normalizedQuery: string,
): boolean {
  if (!normalizedQuery) return true;
  return (
    entry.customer.name.toLowerCase().includes(normalizedQuery) ||
    entry.customer.code.toLowerCase().includes(normalizedQuery)
  );
}

function summarizeOverdueItems(items: OverdueCustomer[]) {
  const totalOverdueCents = items.reduce(
    (sum, entry) => sum + entry.overdueCents,
    0,
  );
  const distinctPortfolios = new Set(
    items.map((entry) => entry.seller?.id).filter(Boolean),
  ).size;
  const topOverdue = items[0] ?? null;

  return { totalOverdueCents, distinctPortfolios, topOverdue };
}

export function OverdueCustomersPage({
  client,
  onUnauthorized,
}: OverdueCustomersPageProps) {
  const [selectedSellerId, setSelectedSellerId] = useState<string>("");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [sortOrder, setSortOrder] = useState<SortOrder>("delay");
  const [expandedCustomerIds, setExpandedCustomerIds] = useState<Set<string>>(
    () => new Set(),
  );

  const { data, error, isPending, isError, isPlaceholderData, refetch } =
    useQuery({
      ...overdueCustomersQueryOptions(client, selectedSellerId || null),
      // Another portfolio replaces the one on screen only when it arrives.
      placeholderData: keepPreviousData,
    });

  useEffect(() => {
    if (error instanceof ApiError && error.status === 401) {
      onUnauthorized();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [error]);

  const normalizedQuery = searchTerm.trim().toLowerCase();
  const visibleItems = (data?.items ?? []).filter((entry) =>
    matchesCustomerQuery(entry, normalizedQuery),
  );
  const { totalOverdueCents, distinctPortfolios, topOverdue } =
    summarizeOverdueItems(visibleItems);

  function toggleCustomer(customerId: string) {
    setExpandedCustomerIds((current) => {
      const next = new Set(current);
      if (next.has(customerId)) {
        next.delete(customerId);
      } else {
        next.add(customerId);
      }
      return next;
    });
  }

  return (
    <div>
      {isPending ? (
        <>
          <p className="sr-only" role="status">
            Carregando clientes em atraso…
          </p>
          {/* The shape of what is coming: three indicators, then the table. */}
          <div
            aria-hidden="true"
            className="animate-pulse motion-reduce:animate-none"
          >
            <MetricGroupSkeleton className="mt-8" />
            <div className="border-border-default bg-surface-card mt-8 rounded-lg border">
              <div className="px-4 py-3">
                <div className="bg-surface-track h-5 w-64 rounded" />
                <div className="bg-surface-track mt-2 h-9 w-full max-w-xs rounded-md" />
              </div>
              <div className="bg-surface-table-head h-9" />
              {[0, 1, 2].map((row) => (
                <div
                  className="border-border-default flex h-14 items-center justify-between border-t px-4"
                  key={row}
                >
                  <div className="bg-surface-track h-4 w-52 rounded" />
                  <div className="bg-surface-track h-4 w-24 rounded" />
                  <div className="bg-surface-track h-4 w-16 rounded" />
                </div>
              ))}
            </div>
          </div>
        </>
      ) : null}

      {isError ? (
        <div
          className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900 dark:border-red-800 dark:bg-red-950 dark:text-red-200"
          role="alert"
        >
          <p className="font-medium">
            Não foi possível carregar os clientes em atraso.
          </p>
          <p className="mt-1">{getFailureReason(error)}</p>
          <button
            className="mt-3 rounded-lg border border-current px-3 py-1.5 font-medium"
            onClick={() => void refetch()}
            type="button"
          >
            Tentar novamente
          </button>
        </div>
      ) : null}

      {data ? (
        <div
          aria-busy={isPlaceholderData}
          className={`transition-opacity duration-200 motion-reduce:transition-none ${isPlaceholderData ? "opacity-60 delay-150" : ""}`}
        >
          <MetricGroup
            metrics={[
              {
                label: "Clientes em atraso",
                icon: "users",
                value: String(visibleItems.length),
                detail: `em ${distinctPortfolios} ${
                  distinctPortfolios === 1 ? "carteira" : "carteiras"
                }`,
              },
              {
                label: "Valor vencido",
                icon: "wallet",
                value: formatCents(totalOverdueCents),
                detail: "soma dos títulos vencidos",
              },
              {
                label: "Maior atraso",
                icon: "clock",
                value: topOverdue ? `${topOverdue.maxDaysLate} dias` : "0 dias",
                detail: topOverdue
                  ? topOverdue.customer.name
                  : "Sem títulos vencidos",
              },
            ]}
          />

          <div className="border-border-default bg-surface-card mt-8 overflow-hidden rounded-lg border">
            <SectionHeader icon="users" title="Clientes com títulos vencidos" />

            <div className="border-border-default flex flex-col gap-3 border-b px-4 py-2.5 sm:flex-row sm:items-center">
              <SearchField
                label="Buscar cliente"
                onChange={setSearchTerm}
                value={searchTerm}
              />

              <div className="flex flex-1 flex-wrap items-center justify-between gap-3">
                <select
                  aria-label="Carteira"
                  className={selectClass}
                  onChange={(event) => setSelectedSellerId(event.target.value)}
                  value={selectedSellerId}
                >
                  <option value="">Todas as carteiras</option>
                  {data.sellers.map((seller) => (
                    <option key={seller.id} value={seller.id}>
                      {seller.name}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Ordenar por"
                  className={`${selectClass} order-last`}
                  onChange={(event) =>
                    setSortOrder(event.target.value as SortOrder)
                  }
                  value={sortOrder}
                >
                  {Object.entries(sortOptions).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {visibleItems.length === 0 ? (
              <p className="animate-results-in text-text-muted p-6 text-sm motion-reduce:animate-none">
                Nenhum cliente com títulos vencidos.
              </p>
            ) : (
              <div className="relative overflow-x-auto">
                <table
                  aria-label="Clientes em atraso"
                  className="w-full min-w-xl text-left text-sm"
                >
                  <thead className="border-border-default bg-surface-table-head text-text-secondary border-b text-xs">
                    <tr>
                      <th className="px-4 py-2.5 font-medium" scope="col">
                        Cliente
                      </th>
                      <th className="px-4 py-2.5 font-medium" scope="col">
                        Vendedor
                      </th>
                      <th
                        className="px-4 py-2.5 text-right font-medium"
                        scope="col"
                      >
                        Valor vencido
                      </th>
                      <th
                        className="px-4 py-2.5 text-right font-medium"
                        scope="col"
                      >
                        Maior atraso
                      </th>
                      <th className="w-10" scope="col">
                        <span className="sr-only">Detalhes</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortCustomers(visibleItems, sortOrder).map((entry) => {
                      const isExpanded = expandedCustomerIds.has(
                        entry.customer.id,
                      );
                      const detailTableId = `overdue-details-${entry.customer.id}`;
                      return (
                        <Fragment key={entry.customer.id}>
                          <tr
                            className={`animate-results-in border-border-default h-14 cursor-pointer border-b transition-colors last:border-b-0 motion-reduce:animate-none ${isExpanded ? "bg-surface-selected" : "hover:bg-surface-hover"}`}
                            onClick={() => toggleCustomer(entry.customer.id)}
                          >
                            <td className="px-4 py-2">
                              <button
                                aria-controls={
                                  isExpanded ? detailTableId : undefined
                                }
                                aria-expanded={isExpanded}
                                className="flex w-full flex-col text-left"
                                onClick={(event) => {
                                  event.stopPropagation();
                                  toggleCustomer(entry.customer.id);
                                }}
                                type="button"
                              >
                                <span className="text-text-primary font-medium">
                                  {entry.customer.name}
                                </span>
                                <span className="text-text-secondary font-mono text-xs">
                                  {entry.customer.code}
                                </span>
                              </button>
                            </td>
                            <td className="text-text-primary px-4 py-2">
                              {entry.seller?.name ?? "Sem carteira"}
                            </td>
                            <td className="text-text-primary px-4 py-2 text-right font-semibold whitespace-nowrap tabular-nums">
                              {formatCents(entry.overdueCents)}
                            </td>
                            <td className="px-4 py-2 text-right whitespace-nowrap">
                              <span className="text-text-primary inline-flex items-center gap-2 tabular-nums">
                                <span
                                  aria-hidden="true"
                                  className={`h-1.5 w-1.5 rounded-full ${delayDotClass(entry.maxDaysLate)}`}
                                />
                                {entry.maxDaysLate} dias
                              </span>
                            </td>
                            <td className="pr-4">
                              <svg
                                aria-hidden="true"
                                className={`text-text-muted h-4 w-4 transition-transform duration-200 motion-reduce:transition-none ${isExpanded ? "rotate-90" : ""}`}
                                fill="none"
                                stroke="currentColor"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="1.6"
                                viewBox="0 0 24 24"
                              >
                                <path d="m9 6 6 6-6 6" />
                              </svg>
                            </td>
                          </tr>

                          {isExpanded ? (
                            <tr className="border-border-default bg-surface-muted border-b last:border-b-0">
                              <td className="px-6 py-2" colSpan={5}>
                                <table
                                  aria-label={`Títulos vencidos de ${entry.customer.name}`}
                                  className="w-full text-left text-sm tabular-nums"
                                  id={detailTableId}
                                >
                                  <thead className="border-border-default text-text-secondary border-b text-xs">
                                    <tr>
                                      <th
                                        className="px-2 py-2.5 font-medium"
                                        scope="col"
                                      >
                                        Título
                                      </th>
                                      <th
                                        className="px-2 py-2.5 font-medium"
                                        scope="col"
                                      >
                                        Vencimento
                                      </th>
                                      <th
                                        className="px-2 py-2.5 text-right font-medium"
                                        scope="col"
                                      >
                                        Atraso
                                      </th>
                                      <th
                                        className="px-2 py-2.5 text-right font-medium"
                                        scope="col"
                                      >
                                        Valor
                                      </th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {entry.receivables.map((rec) => (
                                      <tr
                                        className="border-border-default border-b last:border-b-0"
                                        key={rec.erpId}
                                      >
                                        <td className="text-text-primary px-2 py-2.5 font-mono text-sm">
                                          <span>{rec.erpId}</span>{" "}
                                          <span className="text-text-secondary">
                                            ({rec.installment})
                                          </span>
                                        </td>
                                        <td className="text-text-primary px-2 py-2.5 text-sm">
                                          {formatDueDate(rec.dueDate)}
                                        </td>
                                        <td className="text-text-primary px-2 py-2.5 text-right text-sm">
                                          {rec.daysLate} dias
                                        </td>
                                        <td className="text-text-primary px-2 py-2.5 text-right text-sm font-semibold">
                                          {formatCents(rec.amountCents)}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </td>
                            </tr>
                          ) : null}
                        </Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
