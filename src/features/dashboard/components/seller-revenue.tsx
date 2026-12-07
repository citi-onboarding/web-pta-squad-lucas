import { SectionHeader } from "@/shared/components/section-header";
import { formatCents } from "@/shared/lib/format-cents";

import { formatPercent } from "../lib/revenue-format";
import type { WeeklyRevenue } from "../types/weekly-revenue";

// One scale for every bar: the leader of the week fills the track.
export function SellerRevenue({ revenue }: { revenue: WeeklyRevenue }) {
  const sellers = revenue.bySeller.toSorted(
    (a, b) => b.revenueCents - a.revenueCents,
  );
  const topCents = sellers[0]?.revenueCents ?? 0;

  return (
    <section
      aria-labelledby="seller-revenue-title"
      className="border-border-default bg-surface-card min-w-0 overflow-hidden rounded-lg border"
    >
      <SectionHeader
        aside={`${sellers.length} ${sellers.length === 1 ? "vendedor" : "vendedores"}`}
        icon="users"
        title="Faturamento por vendedor"
        titleId="seller-revenue-title"
      />
      {sellers.length === 0 ? (
        <p className="text-text-muted p-5 text-sm">
          Sem faturamento por vendedor nesta semana.
        </p>
      ) : (
        <>
          <div
            aria-hidden="true"
            className="border-border-default bg-surface-table-head text-text-secondary flex items-center justify-between gap-4 border-b px-5 py-2.5 text-xs font-medium"
          >
            <span>Vendedor</span>
            <span className="flex gap-3">
              <span>Faturamento da semana</span>
              <span className="min-w-14 text-right">Participação</span>
            </span>
          </div>
          <ul className="divide-border-default divide-y">
            {sellers.map((seller, index) => (
              <li
                className="hover:bg-surface-hover px-5 py-3.5 transition-colors motion-reduce:transition-none"
                key={seller.sellerId ?? "unassigned"}
              >
                <div className="flex items-baseline justify-between gap-4">
                  <p className="text-text-primary min-w-0 font-medium break-words">
                    {seller.sellerName}
                  </p>
                  <p className="text-text-primary shrink-0 text-right tabular-nums">
                    <span className="font-semibold">
                      {formatCents(seller.revenueCents)}
                    </span>
                    <span className="text-text-secondary ml-3 inline-block min-w-14 text-sm">
                      {formatPercent(seller.sharePct)}
                    </span>
                  </p>
                </div>
                <div
                  aria-hidden="true"
                  className="bg-surface-track mt-2 h-2 overflow-hidden rounded-sm"
                >
                  <div
                    className={`${index === 0 && seller.revenueCents > 0 ? "bg-brand-amber" : "bg-bar"} h-full rounded-sm`}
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
        </>
      )}
    </section>
  );
}
