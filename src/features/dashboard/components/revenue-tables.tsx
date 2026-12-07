import { SectionHeader } from "@/shared/components/section-header";
import { formatCents } from "@/shared/lib/format-cents";

import { formatPercent, stateName } from "../lib/revenue-format";
import type { WeeklyRevenue } from "../types/weekly-revenue";

const head = "px-4 py-2.5 font-medium";

export function StateRevenue({ revenue }: { revenue: WeeklyRevenue }) {
  const states = revenue.byState.toSorted(
    (a, b) => b.revenueCents - a.revenueCents,
  );
  const topShare = states[0]?.sharePct ?? 0;

  return (
    <section
      aria-labelledby="state-revenue-title"
      className="border-border-default bg-surface-card min-w-0 overflow-hidden rounded-lg border"
    >
      <SectionHeader
        aside={`${states.length} ${states.length === 1 ? "estado" : "estados"}`}
        icon="mapPin"
        title="Faturamento por estado"
        titleId="state-revenue-title"
      />
      {states.length === 0 ? (
        <p className="text-text-muted p-5 text-sm">
          Sem faturamento por estado nesta semana.
        </p>
      ) : (
        <div className="relative overflow-x-auto">
          <table
            aria-label="Faturamento por estado"
            className="w-full text-left text-sm"
          >
            <thead className="border-border-default bg-surface-table-head text-text-secondary border-b text-xs">
              <tr>
                <th className={head} scope="col">
                  Estado
                </th>
                <th className={`${head} text-right`} scope="col">
                  Faturamento da semana
                </th>
                <th className={`${head} text-right`} scope="col">
                  Participação
                </th>
              </tr>
            </thead>
            <tbody>
              {states.map((row) => (
                <tr
                  className="border-border-default hover:bg-surface-hover text-text-primary border-b transition-colors last:border-b-0 motion-reduce:transition-none"
                  key={row.state}
                >
                  <th className="px-4 py-3 font-normal" scope="row">
                    <span className="font-medium">{stateName(row.state)}</span>
                    {stateName(row.state) === row.state ? null : (
                      <span className="text-text-secondary ml-2 font-mono text-xs">
                        {row.state}
                      </span>
                    )}
                  </th>
                  <td className="px-4 py-3 text-right whitespace-nowrap tabular-nums">
                    {formatCents(row.revenueCents)}
                  </td>
                  <td className="px-4 py-3">
                    <span className="flex items-center justify-end gap-3 tabular-nums">
                      <span
                        aria-hidden="true"
                        className="bg-surface-track hidden h-1.5 w-16 overflow-hidden rounded-sm sm:block"
                      >
                        <span
                          className="bg-bar block h-full rounded-sm"
                          style={{
                            width: topShare
                              ? `${(100 * row.sharePct) / topShare}%`
                              : "0%",
                          }}
                        />
                      </span>
                      <span className="min-w-14 text-right">
                        {formatPercent(row.sharePct)}
                      </span>
                    </span>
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
