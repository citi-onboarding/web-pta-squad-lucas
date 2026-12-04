import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";
import { getFailureReason } from "@/shared/lib/get-failure-reason";

import { stepWeek } from "../lib/revenue-format";
import { weeklyRevenueQueryOptions } from "../queries/weekly-revenue-query";
import { RevenueCards } from "./revenue-cards";
import { RevenueTables } from "./revenue-tables";

type Props = {
  client: ApiClient;
  weekStart?: string;
  onWeekChange: (day?: string) => void;
  onUnauthorized: () => void;
};

const controlClass =
  "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0E1B3D] disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100";

export function WeeklyRevenueView({
  client,
  weekStart,
  onWeekChange,
  onUnauthorized,
}: Props) {
  const { data, error, isError, isFetching, isPending, refetch } = useQuery(
    weeklyRevenueQueryOptions(client, weekStart),
  );

  useEffect(() => {
    if (error instanceof ApiError && error.status === 401) {
      onUnauthorized();
    }
  }, [error, onUnauthorized]);

  const referenceDay = data?.weekStart;
  function move(direction: -1 | 1) {
    if (referenceDay) onWeekChange(stepWeek(referenceDay, direction));
  }

  return (
    <div className="grid min-w-0 gap-4">
      <div className="flex flex-wrap items-end gap-2">
        <label className="grid gap-1 text-sm font-medium text-[#4A5672] dark:text-zinc-300">
          Semana de referência
          <input
            className={controlClass}
            type="date"
            value={weekStart ?? referenceDay ?? ""}
            onChange={(event) =>
              onWeekChange(event.currentTarget.value || undefined)
            }
          />
        </label>
        <button
          className={controlClass}
          disabled={!referenceDay}
          onClick={() => move(-1)}
          type="button"
        >
          Semana anterior
        </button>
        <button
          className={controlClass}
          disabled={!referenceDay}
          onClick={() => move(1)}
          type="button"
        >
          Próxima semana
        </button>
        {weekStart !== undefined ? (
          <button
            className={controlClass}
            onClick={() => onWeekChange()}
            type="button"
          >
            Semana atual
          </button>
        ) : null}
      </div>

      {isPending ? (
        <p role="status" className="text-sm">
          Carregando faturamento da semana…
        </p>
      ) : null}
      {isError ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900 dark:border-red-800 dark:bg-red-950 dark:text-red-200"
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
        <>
          <RevenueCards revenue={data} />
          <RevenueTables revenue={data} />
        </>
      ) : null}
    </div>
  );
}
