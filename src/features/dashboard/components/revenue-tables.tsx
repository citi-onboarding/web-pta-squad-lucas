import type { ReactNode } from "react";

import { formatCents } from "@/shared/lib/format-cents";

import { formatPercent } from "../lib/revenue-format";
import type { WeeklyRevenue } from "../types/weekly-revenue";

type Row = {
  id: string;
  label: string;
  revenueCents: number;
  sharePct: number;
};

function RevenueTable({
  title,
  column,
  rows,
}: {
  title: string;
  column: string;
  rows: Row[];
}) {
  return (
    <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
      <h2 className="px-4 py-4 text-base font-bold text-[#0E1B3D] dark:text-zinc-100">
        {title}
      </h2>
      {rows.length === 0 ? (
        <p className="px-4 pb-4 text-sm text-[#4A5672] dark:text-zinc-300">
          Sem faturamento por {column.toLowerCase()} nesta semana.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table aria-label={title} className="w-full text-left text-sm">
            <thead className="bg-[#F8FAFC] text-xs text-[#4A5672] dark:bg-zinc-800 dark:text-zinc-200">
              <tr>
                <th className="px-3 py-3" scope="col">
                  {column}
                </th>
                <th className="px-3 py-3 text-right" scope="col">
                  Faturamento da semana
                </th>
                <th className="px-3 py-3 text-right" scope="col">
                  Participação
                </th>
              </tr>
            </thead>
            <tbody>
              {rows
                .toSorted((a, b) => b.revenueCents - a.revenueCents)
                .map((row) => (
                  <tr
                    key={row.id}
                    className="border-t border-slate-100 dark:border-zinc-800"
                  >
                    <th
                      className="px-3 py-3 font-medium break-words text-[#0E1B3D] dark:text-zinc-100"
                      scope="row"
                    >
                      {row.label}
                    </th>
                    <td className="px-3 py-3 text-right whitespace-nowrap tabular-nums">
                      {formatCents(row.revenueCents)}
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums">
                      {formatPercent(row.sharePct)}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

// Cards as in the approved prototype: the top seller of the week is amber and
// every bar is proportional to that seller.
function SellerRevenue({ revenue }: { revenue: WeeklyRevenue }) {
  const sellers = revenue.bySeller.toSorted(
    (a, b) => b.revenueCents - a.revenueCents,
  );
  const topCents = sellers[0]?.revenueCents ?? 0;

  return (
    <section
      aria-labelledby="seller-revenue-title"
      className="min-w-0 rounded-[22px] border border-[rgba(14,27,61,0.06)] bg-white px-6 py-[22px] shadow-[0_1px_2px_rgba(14,27,61,0.04),0_16px_36px_-18px_rgba(14,27,61,0.18)] dark:border-zinc-800 dark:bg-zinc-900"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id="seller-revenue-title"
          className="text-[13px] font-semibold text-[#6B778F] dark:text-zinc-300"
        >
          Faturamento por vendedor
        </h2>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF1F6] py-1 pr-[11px] pl-[9px] text-[12.5px] font-semibold whitespace-nowrap text-[#4A5672] dark:bg-zinc-800 dark:text-zinc-200">
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 flex-none rounded-full bg-current"
          />
          {revenue.isCurrentWeek ? "esta semana" : "semana selecionada"}
        </span>
      </div>
      {sellers.length === 0 ? (
        <p className="mt-4 text-sm text-[#4A5672] dark:text-zinc-300">
          Sem faturamento por vendedor nesta semana.
        </p>
      ) : (
        <ul className="mt-4 flex flex-wrap gap-3.5">
          {sellers.map((seller, index) => (
            <li
              key={seller.sellerId ?? "unassigned"}
              className="min-w-0 flex-[1_1_150px] rounded-2xl bg-[#F6F8FB] p-4 dark:bg-zinc-800"
            >
              <p className="text-sm font-medium break-words text-[#0E1B3D] dark:text-zinc-100">
                {seller.sellerName}
              </p>
              <p className="mt-1.5 text-xl font-bold text-[#0E1B3D] tabular-nums dark:text-zinc-50">
                {formatCents(seller.revenueCents)}
              </p>
              <p className="text-sm text-[#4A5672] tabular-nums dark:text-zinc-300">
                {formatPercent(seller.sharePct)}
              </p>
              <div
                aria-hidden="true"
                className="mt-2.5 h-1.5 overflow-hidden rounded bg-[#E3E8F0] dark:bg-zinc-700"
              >
                <div
                  className={`h-full rounded ${index === 0 ? "bg-[#F4A524]" : "bg-[#22336A] dark:bg-indigo-400"}`}
                  style={{
                    width: topCents
                      ? `${(100 * seller.revenueCents) / topCents}%`
                      : "0%",
                  }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function RevenueTables({
  revenue,
  overdueSummary,
}: {
  revenue: WeeklyRevenue;
  overdueSummary?: ReactNode;
}) {
  return (
    <div className="grid gap-4">
      <SellerRevenue revenue={revenue} />
      {overdueSummary ? (
        <div className="grid min-w-0 gap-4 lg:grid-cols-3">
          {overdueSummary}
        </div>
      ) : null}
      <RevenueTable
        title="Faturamento por estado"
        column="Estado"
        rows={revenue.byState.map((row) => ({
          ...row,
          id: row.state,
          label: row.state,
        }))}
      />
    </div>
  );
}
