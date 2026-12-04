import { formatCents } from "@/shared/lib/format-cents";

import { formatPercent, weekRange } from "../lib/revenue-format";
import type { WeeklyRevenue } from "../types/weekly-revenue";

export function RevenueCards({ revenue }: { revenue: WeeklyRevenue }) {
  const maxCents = Math.max(revenue.totalCents, revenue.previousWeekCents);
  const weeks = [
    {
      label: "Semana selecionada",
      range: weekRange(revenue.weekStart, revenue.weekEnd),
      total: revenue.totalCents,
      color: "bg-[#F4A524]",
    },
    {
      label: "Semana anterior",
      range: weekRange(revenue.previousWeekStart, revenue.previousWeekEnd),
      total: revenue.previousWeekCents,
      color: "bg-[#22336A] dark:bg-indigo-400",
    },
  ];

  return (
    <section
      aria-labelledby="weekly-revenue-title"
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6 dark:border-zinc-800 dark:bg-zinc-900"
    >
      <h2
        id="weekly-revenue-title"
        className="text-xl font-bold text-[#0E1B3D] dark:text-zinc-100"
      >
        Faturamento da semana
      </h2>
      <div className="mt-4 grid gap-6 sm:grid-cols-2">
        {weeks.map(({ label, range, total, color }) => (
          <div key={label} className="min-w-0">
            <p className="text-sm font-medium text-[#4A5672] dark:text-zinc-300">
              {label}
            </p>
            <p className="mt-1 text-xs text-[#4A5672] dark:text-zinc-300">
              {range}
            </p>
            <p className="mt-1 text-2xl font-bold break-words text-[#0E1B3D] tabular-nums dark:text-zinc-100">
              {formatCents(total)}
            </p>
            <div
              aria-hidden="true"
              className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-zinc-800"
            >
              <div
                className={`h-full rounded-full ${color}`}
                style={{
                  width: maxCents ? `${(100 * total) / maxCents}%` : "0%",
                }}
              />
            </div>
          </div>
        ))}
      </div>
      {revenue.changePct === null ? (
        <p className="mt-4 text-sm text-[#4A5672] dark:text-zinc-300">
          Sem semana anterior para comparar
        </p>
      ) : (
        <p className="mt-4 text-sm text-[#4A5672] dark:text-zinc-300">
          Variação em relação à semana anterior{" "}
          <strong
            className={
              revenue.changePct < 0
                ? "text-red-700 dark:text-red-300"
                : "text-emerald-800 dark:text-emerald-300"
            }
          >
            {revenue.changePct > 0 ? "+" : ""}
            {formatPercent(revenue.changePct)}
          </strong>
        </p>
      )}
    </section>
  );
}
