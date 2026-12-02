import { useQuery } from "@tanstack/react-query";
import { Fragment, useEffect, useState } from "react";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";
import { getFailureReason } from "@/shared/lib/get-failure-reason";

import { formatCents } from "../lib/format-cents";
import { formatDueDate } from "../lib/format-due-date";
import { overdueCustomersQueryOptions } from "../queries/overdue-customers-query";
import type { OverdueCustomer } from "../types/overdue-customer";

type OverdueCustomersPageProps = {
  client: ApiClient;
  onUnauthorized: () => void;
};

function delayBadgeClass(daysLate: number): string {
  if (daysLate >= 25) {
    return "bg-red-50 text-red-700 border-red-200 dark:bg-red-950 dark:text-red-200 dark:border-red-800";
  }
  return "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950 dark:text-amber-200 dark:border-amber-800";
}

function delayDotClass(daysLate: number): string {
  return daysLate >= 25 ? "bg-red-500" : "bg-amber-500";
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
  const [expandedCustomerIds, setExpandedCustomerIds] = useState<Set<string>>(
    () => new Set(),
  );

  const { data, error, isPending, isError, refetch } = useQuery(
    overdueCustomersQueryOptions(client, selectedSellerId || null),
  );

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
      <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50">
        Painel do comercial
      </h1>

      <div
        aria-label="Seções do painel"
        className="mt-4 inline-flex rounded-xl border border-slate-200 bg-white p-1 text-sm dark:border-zinc-700 dark:bg-zinc-900"
      >
        <span className="px-3 py-1.5 text-slate-600 dark:text-zinc-300">
          Semana
        </span>
        <span className="rounded-lg bg-slate-900 px-3 py-1.5 font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900">
          Clientes em atraso
        </span>
        <span className="px-3 py-1.5 text-slate-600 dark:text-zinc-300">
          Evolução mensal
        </span>
      </div>

      <p className="mt-3 text-sm text-slate-600 dark:text-zinc-400">
        Clientes com títulos vencidos, do maior atraso para o menor.
      </p>

      {isPending ? (
        <p className="mt-6 text-sm" role="status">
          Carregando clientes em atraso…
        </p>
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
        <>
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950">
              <p className="flex items-center gap-2 text-xs font-semibold text-red-800 dark:text-red-200">
                <span className="h-2 w-2 rounded-full bg-red-600" />
                Clientes em atraso
              </p>
              <p className="mt-2 text-2xl font-bold text-red-900 dark:text-red-100">
                {visibleItems.length}
              </p>
              <p className="mt-0.5 text-xs text-red-800 dark:text-red-200">
                em {distinctPortfolios}{" "}
                {distinctPortfolios === 1 ? "carteira" : "carteiras"}
              </p>
            </div>

            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950">
              <p className="flex items-center gap-2 text-xs font-semibold text-amber-900 dark:text-amber-200">
                <span className="h-2 w-2 rounded-full bg-amber-600" />
                Valor vencido
              </p>
              <p className="mt-2 text-2xl font-bold text-amber-950 dark:text-amber-100">
                {formatCents(totalOverdueCents)}
              </p>
              <p className="mt-0.5 text-xs text-amber-900 dark:text-amber-200">
                soma dos títulos vencidos
              </p>
            </div>

            <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-4 dark:border-indigo-900 dark:bg-indigo-950">
              <p className="flex items-center gap-2 text-xs font-semibold text-indigo-900 dark:text-indigo-200">
                <span className="h-2 w-2 rounded-full bg-indigo-600" />
                Maior atraso
              </p>
              <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-indigo-100">
                {topOverdue ? `${topOverdue.maxDaysLate} dias` : "0 dias"}
              </p>
              <p className="mt-0.5 truncate text-xs text-slate-700 dark:text-indigo-200">
                {topOverdue ? topOverdue.customer.name : "Sem títulos vencidos"}
              </p>
            </div>
          </div>

          <div className="mt-5 rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-zinc-800">
              <input
                aria-label="Buscar cliente"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 sm:max-w-xs dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Buscar cliente"
                type="search"
                value={searchTerm}
              />

              <div className="flex flex-wrap items-center gap-3">
                <span className="text-xs text-slate-500 dark:text-zinc-400">
                  {visibleItems.length}{" "}
                  {visibleItems.length === 1
                    ? "cliente com títulos vencidos"
                    : "clientes com títulos vencidos"}
                </span>
                <select
                  aria-label="Carteira"
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-800 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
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
              </div>
            </div>

            {visibleItems.length === 0 ? (
              <p className="p-6 text-sm text-slate-600 dark:text-zinc-400">
                Nenhum cliente com títulos vencidos.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table
                  aria-label="Clientes em atraso"
                  className="w-full min-w-xl text-left text-sm"
                >
                  <thead className="border-b border-slate-200 text-xs text-slate-500 dark:border-zinc-800 dark:text-zinc-400">
                    <tr>
                      <th className="px-4 py-3 font-medium" scope="col">
                        Cliente
                      </th>
                      <th className="px-4 py-3 font-medium" scope="col">
                        Vendedor
                      </th>
                      <th
                        className="px-4 py-3 text-right font-medium"
                        scope="col"
                      >
                        Valor vencido
                      </th>
                      <th
                        className="px-4 py-3 text-right font-medium"
                        scope="col"
                      >
                        Maior atraso
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleItems.map((entry) => {
                      const isExpanded = expandedCustomerIds.has(
                        entry.customer.id,
                      );
                      const detailTableId = `overdue-details-${entry.customer.id}`;
                      return (
                        <Fragment key={entry.customer.id}>
                          <tr
                            className="cursor-pointer border-b border-slate-100 hover:bg-slate-50/70 dark:border-zinc-800 dark:hover:bg-zinc-800/40"
                            onClick={() => toggleCustomer(entry.customer.id)}
                          >
                            <td className="px-4 py-3">
                              <button
                                aria-controls={
                                  isExpanded ? detailTableId : undefined
                                }
                                aria-expanded={isExpanded}
                                className="group flex w-full flex-col text-left"
                                onClick={(event) => {
                                  event.stopPropagation();
                                  toggleCustomer(entry.customer.id);
                                }}
                                type="button"
                              >
                                <span className="font-semibold text-slate-900 group-hover:underline dark:text-zinc-100">
                                  {entry.customer.name}
                                </span>
                                <span className="font-mono text-xs text-slate-500 dark:text-zinc-400">
                                  {entry.customer.code}
                                </span>
                              </button>
                            </td>
                            <td className="px-4 py-3 text-slate-700 dark:text-zinc-300">
                              {entry.seller?.name ?? "Sem carteira"}
                            </td>
                            <td className="px-4 py-3 text-right font-semibold text-slate-900 dark:text-zinc-100">
                              {formatCents(entry.overdueCents)}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <span className="inline-flex items-center gap-2">
                                <span
                                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${delayBadgeClass(entry.maxDaysLate)}`}
                                >
                                  <span
                                    className={`h-1.5 w-1.5 rounded-full ${delayDotClass(entry.maxDaysLate)}`}
                                  />
                                  {entry.maxDaysLate} dias
                                </span>
                                <span
                                  aria-hidden="true"
                                  className="text-xs text-slate-400"
                                >
                                  {isExpanded ? "▾" : "▸"}
                                </span>
                              </span>
                            </td>
                          </tr>

                          {isExpanded ? (
                            <tr className="border-b border-slate-200 bg-slate-50/60 dark:border-zinc-800 dark:bg-zinc-950/60">
                              <td className="px-6 py-3" colSpan={4}>
                                <table
                                  aria-label={`Títulos vencidos de ${entry.customer.name}`}
                                  className="w-full text-left text-xs"
                                  id={detailTableId}
                                >
                                  <thead className="border-b border-slate-200 text-slate-500 dark:border-zinc-800 dark:text-zinc-400">
                                    <tr>
                                      <th
                                        className="px-2 py-2 font-medium"
                                        scope="col"
                                      >
                                        Título
                                      </th>
                                      <th
                                        className="px-2 py-2 font-medium"
                                        scope="col"
                                      >
                                        Vencimento
                                      </th>
                                      <th
                                        className="px-2 py-2 text-right font-medium"
                                        scope="col"
                                      >
                                        Atraso
                                      </th>
                                      <th
                                        className="px-2 py-2 text-right font-medium"
                                        scope="col"
                                      >
                                        Valor
                                      </th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {entry.receivables.map((rec) => (
                                      <tr
                                        className="border-b border-slate-100 last:border-b-0 dark:border-zinc-800/60"
                                        key={rec.erpId}
                                      >
                                        <td className="px-2 py-2 font-mono text-slate-700 dark:text-zinc-300">
                                          <span>{rec.erpId}</span>{" "}
                                          <span className="text-slate-500">
                                            ({rec.installment})
                                          </span>
                                        </td>
                                        <td className="px-2 py-2 text-slate-700 dark:text-zinc-300">
                                          {formatDueDate(rec.dueDate)}
                                        </td>
                                        <td className="px-2 py-2 text-right text-slate-700 dark:text-zinc-300">
                                          {rec.daysLate} dias
                                        </td>
                                        <td className="px-2 py-2 text-right font-medium text-slate-900 dark:text-zinc-100">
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
        </>
      ) : null}
    </div>
  );
}
