import { useNavigate } from "react-router-dom";

import { MetricGroup } from "@/shared/components/metric-group";
import type { Metric } from "@/shared/components/metric-group";
import { MetricGroupSkeleton } from "@/shared/components/metric-group-skeleton";
import type { ApiClient } from "@/shared/lib/api/create-client";
import { getFailureReason } from "@/shared/lib/get-failure-reason";

import {
  formatSummaryAmount,
  monthAbbreviation,
} from "../lib/monthly-revenue-format";
import { getMonthlyOverview } from "../lib/monthly-revenue-overview";
import { formatPercent } from "../lib/revenue-format";
import { useMonthlyRevenueSeries } from "../queries/use-monthly-revenue";
import type { MonthlyRevenuePoint } from "../types/monthly-revenue";
import { MonthlyRevenueChart } from "./monthly-revenue-chart";

function MonthlyOverview({
  months,
  onSelect,
}: {
  months: MonthlyRevenuePoint[];
  onSelect: (month: string) => void;
}) {
  const overview = getMonthlyOverview(months);
  if (!overview) return null;
  const {
    latest,
    years,
    best,
    currentYear,
    previousYear,
    previousTotalCents,
    currentTotalCents,
    comparison,
  } = overview;
  const lastMonth = monthAbbreviation(latest.month);
  const through = comparison ? monthAbbreviation(comparison.through) : null;
  const completedPeriod = through === "jan" ? "jan" : `jan a ${through}`;

  const metrics: Metric[] = [
    ...(previousTotalCents !== null
      ? [
          {
            label: `Faturamento em ${previousYear}`,
            icon: "calendar" as const,
            value: formatSummaryAmount(previousTotalCents),
            detail: "Soma de jan a dez",
          },
        ]
      : []),
    {
      label:
        lastMonth === "jan"
          ? `Jan de ${currentYear}`
          : `Jan a ${lastMonth} de ${currentYear}`,
      icon: "trendingUp",
      value: formatSummaryAmount(currentTotalCents),
      detail: comparison
        ? `${comparison.percentage > 0 ? "+" : ""}${formatPercent(comparison.percentage)} de ${completedPeriod} em relação ao mesmo período de ${previousYear}`
        : "Inclui o faturamento do mês atual até hoje.",
      detailTone: comparison
        ? comparison.percentage > 0
          ? "positive"
          : comparison.percentage < 0
            ? "negative"
            : undefined
        : undefined,
    },
    {
      label: "Melhor mês",
      icon: "wallet",
      value:
        best.totalCents > 0
          ? `${monthAbbreviation(best.month)}/${best.month.slice(0, 4)}`
          : "—",
      detail:
        best.totalCents > 0
          ? formatSummaryAmount(best.totalCents)
          : "Sem faturamento no período.",
    },
  ];

  return (
    <>
      <MetricGroup className="mt-0" metrics={metrics} />
      <MonthlyRevenueChart
        years={years}
        currentYear={currentYear}
        best={best}
        selected={null}
        onSelect={onSelect}
      />
    </>
  );
}

export function RevenueError({
  message,
  error,
  pending,
  onRetry,
}: {
  message: string;
  error: Error;
  pending: boolean;
  onRetry: () => void;
}) {
  return (
    <div
      role="alert"
      className="rounded-card border border-red-200 bg-red-50 p-4 text-sm text-red-900"
    >
      <p className="font-medium">{message}</p>
      <p className="mt-1">{getFailureReason(error)}</p>
      <button
        className="mt-3 rounded-md border border-current px-3 py-1.5 font-medium"
        disabled={pending}
        onClick={onRetry}
        type="button"
      >
        Tentar novamente
      </button>
    </div>
  );
}

export function MonthlyRevenueView({
  client,
  onUnauthorized,
}: {
  client: ApiClient;
  onUnauthorized: () => void;
}) {
  const navigate = useNavigate();
  const series = useMonthlyRevenueSeries(client, onUnauthorized);

  return (
    <div className="mt-3 min-w-0 space-y-4">
      {series.isPending ? (
        <>
          <p className="sr-only" role="status">
            Carregando faturamento mensal…
          </p>
          <MetricGroupSkeleton className="animate-pulse motion-reduce:animate-none" />
        </>
      ) : null}
      {series.isError ? (
        <RevenueError
          message="Não foi possível carregar o faturamento mensal."
          error={series.error}
          pending={series.isFetching}
          onRetry={() => void series.refetch()}
        />
      ) : null}
      {series.data ? (
        <MonthlyOverview
          months={series.data.months}
          onSelect={(month) => void navigate(`/painel/evolucao/${month}`)}
        />
      ) : null}
    </div>
  );
}
