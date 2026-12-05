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
      color: "bg-[#C9D3E9] dark:bg-indigo-400",
    },
  ];

  return (
    <section
      aria-labelledby="weekly-revenue-title"
      className="min-w-0 rounded-[22px] border border-[rgba(14,27,61,0.06)] bg-white p-6 shadow-[0_1px_2px_rgba(14,27,61,0.04),0_16px_36px_-18px_rgba(14,27,61,0.18)] dark:border-zinc-800 dark:bg-zinc-900"
    >
      <div className="flex items-start justify-between gap-3">
        <h2
          id="weekly-revenue-title"
          className="text-sm font-semibold text-[#64728A] dark:text-zinc-300"
        >
          Faturamento da semana
        </h2>
        <span
          aria-hidden="true"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#FFF4DF] text-[#B87300]"
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m3 17 6-6 4 4 8-9M15 6h6v6" />
          </svg>
        </span>
      </div>
      <p className="mt-2 text-[clamp(1.75rem,4vw,2.75rem)] leading-tight font-bold tracking-tight break-words text-[#0E1B3D] tabular-nums dark:text-zinc-100">
        {formatCents(revenue.totalCents)}
      </p>
      {revenue.changePct === null ? (
        <p className="mt-1 text-sm text-[#4A5672] dark:text-zinc-300">
          Sem semana anterior para comparar
        </p>
      ) : (
        <p
          className={`mt-1 text-base ${
            revenue.changePct < 0
              ? "text-[#C41D0D] dark:text-red-300"
              : "text-emerald-800 dark:text-emerald-300"
          }`}
        >
          {revenue.changePct > 0 ? "+" : ""}
          {formatPercent(revenue.changePct)} vs semana anterior
        </p>
      )}
      <p className="mt-2 text-sm text-[#4A5672] dark:text-zinc-300">
        Semana anterior{" "}
        <span className="font-semibold tabular-nums">
          {formatCents(revenue.previousWeekCents)}
        </span>
      </p>
      <div className="mt-5 grid gap-2">
        {weeks.map(({ label, range, total, color }) => (
          <div
            key={label}
            className="grid min-w-0 grid-cols-[7rem_minmax(0,1fr)] items-center gap-3"
          >
            <p className="text-sm text-[#4A5672] dark:text-zinc-300">
              <span className="sr-only">{label} </span>
              {range}
            </p>
            <div
              aria-hidden="true"
              className="h-2.5 overflow-hidden rounded-full bg-[#ECF0F6] dark:bg-zinc-800"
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
    </section>
  );
}
