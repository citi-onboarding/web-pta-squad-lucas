import { useRef } from "react";
import type { ComponentProps } from "react";

import { MetricGroupSkeleton } from "@/shared/components/metric-group-skeleton";
import type { ApiClient } from "@/shared/lib/api/create-client";
import { getFailureReason } from "@/shared/lib/get-failure-reason";

import {
  mondayOf,
  stepWeek,
  todayInRecife,
  weekRangeLong,
} from "../lib/revenue-format";
import { useWeeklyRevenue } from "../queries/use-weekly-revenue";
import { ChurnRiskCard } from "./churn-risk-card";
import { PendingPanel } from "./pending-panel";
import type { PendingItem } from "./pending-panel";
import { StateRevenue } from "./revenue-tables";
import { SellerRevenue } from "./seller-revenue";
import { WeeklyComparison } from "./weekly-comparison";

type Props = {
  client: ApiClient;
  weekStart?: string;
  onWeekChange: (day?: string) => void;
  onUnauthorized: () => void;
  contractItem: PendingItem;
  overdueItem: PendingItem;
  risk: ComponentProps<typeof ChurnRiskCard>;
};

const arrowButton =
  "border-border-default text-brand-navy hover:bg-surface-hover grid size-9 place-items-center rounded-md border bg-surface-card transition-colors disabled:cursor-default disabled:text-text-muted disabled:opacity-50 disabled:hover:bg-surface-card motion-reduce:transition-none";

function Chevron({ direction }: { direction: "left" | "right" }) {
  return (
    <svg
      aria-hidden="true"
      className="size-4"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.75"
      viewBox="0 0 24 24"
    >
      <path d={direction === "left" ? "m15 6-6 6 6 6" : "m9 6 6 6-6 6"} />
    </svg>
  );
}

export function WeeklyRevenueView({
  client,
  weekStart,
  onWeekChange,
  onUnauthorized,
  contractItem,
  overdueItem,
  risk,
}: Props) {
  const { data, error, isError, isFetching, isPending, refetch } =
    useWeeklyRevenue(client, weekStart, onUnauthorized);
  const calendar = useRef<HTMLInputElement>(null);

  const referenceDay = data?.weekStart;
  function move(direction: -1 | 1) {
    if (referenceDay) onWeekChange(stepWeek(referenceDay, direction));
  }

  // Orders waiting for finance have no endpoint for the manager yet.
  const financeItem: PendingItem = {
    label: "Pedidos no financeiro",
    icon: "wallet",
    tone: "navy",
    value: "—",
    detail: "Indisponível no momento",
  };

  return (
    <div className="min-w-0">
      <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="flex items-center gap-2">
          <button
            aria-label="Semana anterior"
            className={arrowButton}
            disabled={!referenceDay}
            onClick={() => move(-1)}
            title="Semana anterior"
            type="button"
          >
            <Chevron direction="left" />
          </button>

          <div className="relative">
            <button
              aria-label={
                referenceDay && data
                  ? `Escolher a semana. Semana de ${weekRangeLong(data.weekStart, data.weekEnd)}`
                  : "Escolher a semana"
              }
              className="border-border-default text-brand-navy hover:bg-surface-hover bg-surface-card flex h-9 min-w-52 items-center justify-center gap-2 rounded-md border px-4 text-sm font-medium tabular-nums transition-colors motion-reduce:transition-none"
              disabled={!referenceDay}
              onClick={() => calendar.current?.showPicker()}
              title="Escolher a semana no calendário"
              type="button"
            >
              {data ? weekRangeLong(data.weekStart, data.weekEnd) : "…"}
            </button>
            {/* The native calendar, opened by the button above. */}
            <label className="sr-only" htmlFor="weekly-revenue-day">
              Semana de referência
            </label>
            <input
              className="pointer-events-none absolute inset-0 opacity-0"
              id="weekly-revenue-day"
              max={todayInRecife(new Date())}
              onChange={(event) => {
                const day = event.currentTarget.value;
                onWeekChange(day ? mondayOf(day) : undefined);
              }}
              ref={calendar}
              tabIndex={-1}
              type="date"
              value={weekStart ?? referenceDay ?? ""}
            />
          </div>

          <button
            aria-label="Próxima semana"
            className={arrowButton}
            disabled={!referenceDay || data.isCurrentWeek}
            onClick={() => move(1)}
            title="Próxima semana"
            type="button"
          >
            <Chevron direction="right" />
          </button>
        </div>

        {weekStart !== undefined ? (
          <button
            className="text-text-secondary hover:text-brand-navy text-sm font-medium underline-offset-2 hover:underline"
            onClick={() => onWeekChange()}
            type="button"
          >
            Voltar à semana atual
          </button>
        ) : null}
      </div>

      {isPending ? (
        <>
          <p className="sr-only" role="status">
            Carregando faturamento da semana…
          </p>
          <div
            aria-hidden="true"
            className="animate-pulse motion-reduce:animate-none"
          >
            <MetricGroupSkeleton className="mt-5" />
            <div className="mt-6 grid gap-6 lg:grid-cols-2">
              {[0, 1].map((panel) => (
                <div
                  className="border-border-default bg-surface-card overflow-hidden rounded-lg border"
                  key={panel}
                >
                  <div className="bg-surface-institutional h-[50px]" />
                  {[0, 1, 2].map((row) => (
                    <div
                      className="border-border-default border-t px-5 py-4"
                      key={row}
                    >
                      <div className="bg-surface-track h-4 w-40 rounded" />
                      <div className="bg-surface-track mt-3 h-2 w-full rounded" />
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </>
      ) : null}

      {isError ? (
        <div
          className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900"
          role="alert"
        >
          <p className="font-medium">
            Não foi possível carregar o faturamento da semana.
          </p>
          <p className="mt-1">{getFailureReason(error)}</p>
          <button
            className="mt-3 rounded-lg border border-current px-3 py-1.5 font-medium"
            disabled={isFetching}
            onClick={() => void refetch()}
            type="button"
          >
            Tentar novamente
          </button>
        </div>
      ) : null}

      {data ? (
        <div aria-busy={false}>
          <div className="mt-5 grid items-stretch gap-6 lg:grid-cols-[64fr_36fr]">
            <WeeklyComparison revenue={data} />
            <ChurnRiskCard {...risk} />
          </div>

          <div className="mt-6">
            <PendingPanel items={[overdueItem, contractItem, financeItem]} />
          </div>

          <div className="mt-6 grid items-start gap-6 lg:grid-cols-2">
            <SellerRevenue revenue={data} />
            <StateRevenue revenue={data} />
          </div>
        </div>
      ) : null}
    </div>
  );
}
