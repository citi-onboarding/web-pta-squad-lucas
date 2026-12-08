import { SectionHeader } from "@/shared/components/section-header";
import { formatCents } from "@/shared/lib/format-cents";

import { formatPercent, weekRangeShort } from "../lib/revenue-format";
import type { WeeklyRevenue } from "../types/weekly-revenue";

type Trend = { rising: boolean | null; percent: string | null; note: string };

// A previous week of zero has no percent: the API answers null, and the card
// says so instead of inventing one.
function trendOf(revenue: WeeklyRevenue): Trend {
  const difference = revenue.totalCents - revenue.previousWeekCents;

  if (revenue.changePct === null) {
    return {
      rising: null,
      percent: null,
      note:
        revenue.totalCents === 0
          ? "Sem faturamento nas duas semanas"
          : "Semana anterior sem faturamento",
    };
  }
  if (difference === 0) {
    return {
      rising: null,
      percent: null,
      note: "Sem variação em relação à semana anterior",
    };
  }
  return {
    rising: difference > 0,
    percent: formatPercent(Math.abs(revenue.changePct)),
    note: "em relação à semana anterior",
  };
}

const arrow = {
  up: "M12 19V5m-6 6 6-6 6 6",
  down: "M12 5v14m-6-6 6 6 6-6",
};

// One protagonist: the current week. The previous one and the difference sit
// below it, lighter, so the comparison reads by hierarchy alone.
export function WeeklyComparison({ revenue }: { revenue: WeeklyRevenue }) {
  const trend = trendOf(revenue);
  const difference = revenue.totalCents - revenue.previousWeekCents;
  const tone =
    trend.rising === null
      ? "text-text-secondary"
      : trend.rising
        ? "text-success"
        : "text-danger";

  return (
    <section
      aria-labelledby="weekly-comparison-title"
      className="border-border-default bg-surface-card min-w-0 overflow-hidden rounded-lg border"
    >
      <SectionHeader
        icon="trendingUp"
        title="Faturamento semanal"
        titleId="weekly-comparison-title"
      />
      <div className="px-5 pt-4 pb-4">
        <p className="text-text-secondary text-sm tabular-nums">
          Semana atual · {weekRangeShort(revenue.weekStart, revenue.weekEnd)}
        </p>
        <p className="text-brand-navy mt-1 text-[2.5rem] leading-tight font-semibold tracking-tight tabular-nums">
          {formatCents(revenue.totalCents)}
        </p>
        <p className={`mt-1 flex items-center gap-1.5 text-sm ${tone}`}>
          {trend.rising !== null ? (
            <svg
              aria-hidden="true"
              className="size-4 shrink-0"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              viewBox="0 0 24 24"
            >
              <path d={trend.rising ? arrow.up : arrow.down} />
            </svg>
          ) : null}
          <span>
            {trend.percent ? (
              <>
                <strong className="font-semibold">
                  {trend.rising ? "+" : "−"}
                  {trend.percent}
                </strong>{" "}
              </>
            ) : null}
            <span className={trend.percent ? "text-text-secondary" : ""}>
              {trend.note}
            </span>
          </span>
        </p>

        <div className="border-border-default mt-4 flex items-start justify-between gap-4 border-t pt-3">
          <div className="min-w-0">
            <p className="text-text-secondary text-xs tabular-nums">
              Semana anterior ·{" "}
              {weekRangeShort(
                revenue.previousWeekStart,
                revenue.previousWeekEnd,
              )}
            </p>
            <p className="text-text-primary mt-0.5 text-base tabular-nums">
              {formatCents(revenue.previousWeekCents)}
            </p>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-text-secondary text-xs">Diferença</p>
            <p className={`mt-0.5 text-base font-medium tabular-nums ${tone}`}>
              {difference === 0
                ? formatCents(0)
                : `${difference > 0 ? "+" : "−"} ${formatCents(Math.abs(difference))}`}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
