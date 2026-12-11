import { MetricGroup } from "@/shared/components/metric-group";
import type { Metric } from "@/shared/components/metric-group";
import { SectionHeader } from "@/shared/components/section-header";
import { formatCents } from "@/shared/lib/format-cents";

import { monthAbbreviation, monthName } from "../lib/monthly-revenue-format";
import { formatPercent } from "../lib/revenue-format";
import type { MonthlyRevenueDetail as MonthDetail } from "../types/monthly-revenue";

const panelStyle =
  "min-w-0 overflow-hidden rounded-card border border-border-default bg-surface-card";
const rowStyle =
  "flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 py-2.5";

export function MonthlyRevenueDetail({ detail }: { detail: MonthDetail }) {
  const { categoryBreakdown, bySeller, previousYearTotalCents, changePct } =
    detail;
  const year = detail.month.slice(0, 4);
  const previousYear = String(Number(year) - 1);
  const previousYearMonth = `${previousYear}-${detail.month.slice(5)}`;
  const monthAbbr = monthAbbreviation(detail.month);

  const metrics: Metric[] = [
    {
      label: `Total em ${monthAbbr}/${year}`,
      icon: "wallet",
      value: formatCents(detail.totalCents),
      detail: "Em títulos emitidos",
    },
    {
      label: `Mesmo mês em ${previousYear}`,
      icon: "calendar",
      value:
        previousYearTotalCents !== null
          ? formatCents(previousYearTotalCents)
          : "—",
      detail:
        previousYearTotalCents !== null
          ? monthName(previousYearMonth)
          : "Sem base no ano anterior",
    },
    {
      label: "Variação anual",
      icon: "trendingUp",
      value:
        changePct !== null
          ? `${changePct > 0 ? "+" : ""}${formatPercent(changePct)}`
          : "—",
      detail:
        changePct !== null
          ? `em relação a ${monthAbbr}/${previousYear}`
          : previousYearTotalCents === 0
            ? "Sem faturamento no mesmo mês anterior"
            : "Sem base para comparação",
      detailTone:
        changePct !== null
          ? changePct > 0
            ? "positive"
            : changePct < 0
              ? "negative"
              : undefined
          : undefined,
    },
  ];

  return (
    <section aria-labelledby="monthly-detail-title" className="space-y-4">
      <h2
        id="monthly-detail-title"
        className="text-brand-navy text-lg font-semibold"
      >
        Detalhes de {monthName(detail.month)}
      </h2>

      <MetricGroup className="mt-0" metrics={metrics} />

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <section aria-labelledby="monthly-seller-title" className={panelStyle}>
          <SectionHeader
            title="Faturamento por vendedor"
            titleId="monthly-seller-title"
            icon="users"
          />
          {bySeller.length ? (
            <dl className="divide-border-default text-text-primary divide-y text-sm">
              {bySeller.map((seller) => (
                <div className={rowStyle} key={seller.sellerId ?? "unassigned"}>
                  <dt className="font-medium">{seller.sellerName}</dt>
                  <dd className="flex items-baseline gap-3 tabular-nums">
                    <span className="whitespace-nowrap">
                      {formatCents(seller.revenueCents)}
                    </span>
                    <span className="text-text-secondary text-xs">
                      {formatPercent(seller.sharePct)}
                    </span>
                  </dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="text-text-secondary p-4 text-sm">
              Sem faturamento por vendedor neste mês.
            </p>
          )}
        </section>

        <section
          aria-labelledby="monthly-category-title"
          className={panelStyle}
        >
          <SectionHeader
            title="Valores por categoria"
            titleId="monthly-category-title"
            icon="fileText"
          />
          <div className="text-text-secondary space-y-2 px-4 py-3 text-sm">
            <p>
              {categoryBreakdown.source === "PORTAL_ORDER_ITEMS"
                ? "Valores dos itens dos pedidos registrados no portal e confirmados pelo ERP."
                : "Valores dos itens dos pedidos faturados no histórico."}
            </p>
            {categoryBreakdown.coverage === "PARTIAL" ? (
              <p className="rounded-md border border-amber-200 bg-amber-50 p-2.5 text-amber-900">
                Cobertura parcial. Há pedidos faturados sem itens disponíveis no
                período ou itens sem categoria.
              </p>
            ) : null}
            {categoryBreakdown.coverage === "UNAVAILABLE" ? (
              <p>Nenhum item de pedido disponível para este mês.</p>
            ) : null}
          </div>
          {categoryBreakdown.items.length ? (
            <dl className="divide-border-default border-border-default text-text-primary divide-y border-t text-sm">
              {categoryBreakdown.items.map(({ category, amountCents }) => (
                <div
                  className={rowStyle}
                  key={
                    category === null ? "uncategorized" : `category-${category}`
                  }
                >
                  <dt className="font-medium">{category ?? "Sem categoria"}</dt>
                  <dd className="whitespace-nowrap tabular-nums">
                    {formatCents(amountCents)}
                  </dd>
                </div>
              ))}
            </dl>
          ) : null}
        </section>
      </div>
    </section>
  );
}
