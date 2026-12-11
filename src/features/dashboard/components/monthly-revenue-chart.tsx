import { formatCents } from "@/shared/lib/format-cents";

import {
  formatMillions,
  monthAbbreviation,
  monthName,
} from "../lib/monthly-revenue-format";
import type { MonthlyRevenuePoint } from "../types/monthly-revenue";

const tones = {
  past: "bg-status-inactive",
  current: "bg-blue-500",
  best: "bg-brand-amber",
};

function LegendItem({
  tone,
  label,
}: {
  tone: keyof typeof tones;
  label: string;
}) {
  return (
    <li className="flex items-center gap-1.5">
      <span
        aria-hidden="true"
        className={`size-2.5 rounded-sm ${tones[tone]}`}
      />
      {label}
    </li>
  );
}

type Props = {
  years: ReadonlyMap<string, MonthlyRevenuePoint[]>;
  currentYear: string;
  best: MonthlyRevenuePoint;
  selected: string | null;
  onSelect: (month: string) => void;
};

export function MonthlyRevenueChart({
  years,
  currentYear,
  best,
  selected,
  onSelect,
}: Props) {
  return (
    <section
      aria-labelledby="monthly-chart-title"
      className="rounded-card border-border-default bg-surface-card min-w-0 border p-4 sm:p-5"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 id="monthly-chart-title" className="text-brand-navy font-semibold">
          Faturamento mensal{" "}
          <span className="text-text-secondary font-normal">(R$ milhões)</span>
        </h2>
        <ul
          aria-label="Legenda"
          className="text-text-secondary flex flex-wrap gap-3 text-xs"
        >
          {[...years.keys()].map((year) => (
            <LegendItem
              key={year}
              label={year}
              tone={year === currentYear ? "current" : "past"}
            />
          ))}
          {best.totalCents > 0 ? (
            <LegendItem label="melhor mês" tone="best" />
          ) : null}
        </ul>
      </div>

      <div className="overflow-x-auto pb-2">
        <div className="flex min-w-max gap-3">
          {[...years].map(([year, points]) => (
            <div
              className="flex min-w-0 flex-col"
              key={year}
              style={{ flexGrow: points.length }}
            >
              <div className="border-border-default flex gap-1 border-b pb-1">
                {points.map(({ month, totalCents }) => {
                  const tone =
                    best.totalCents > 0 && month === best.month
                      ? "best"
                      : year === currentYear
                        ? "current"
                        : "past";
                  const label = `${monthName(month)} · ${formatCents(totalCents)}`;
                  const percentage = best.totalCents
                    ? (totalCents * 88) / best.totalCents
                    : 0;
                  return (
                    <button
                      aria-label={label}
                      aria-pressed={selected === month}
                      className="text-brand-navy hover:bg-surface-hover aria-pressed:bg-surface-selected flex min-w-9 flex-1 flex-col items-center rounded-sm px-0.5 text-xs focus-visible:-outline-offset-2 sm:min-w-8"
                      key={month}
                      onClick={() => onSelect(month)}
                      title={label}
                      type="button"
                    >
                      <span
                        aria-hidden="true"
                        className="flex h-44 w-full flex-col justify-end px-0.5 sm:h-48"
                      >
                        <span className="mb-1 tabular-nums">
                          {formatMillions(totalCents)}
                        </span>
                        <span
                          className={`rounded-t-md ${tones[tone]}`}
                          style={{
                            height: `${percentage}%`,
                            minHeight: totalCents > 0 ? 2 : 0,
                          }}
                        />
                      </span>
                      <span aria-hidden="true" className="pt-2 pb-1">
                        {monthAbbreviation(month)}
                      </span>
                    </button>
                  );
                })}
              </div>
              <span className="text-brand-navy mt-2 text-xs font-semibold">
                {year}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
