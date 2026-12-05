import type { ApiClient } from "@/shared/lib/api/create-client";
import { formatCents } from "@/shared/lib/format-cents";
import { getFailureReason } from "@/shared/lib/get-failure-reason";

import { useOverdueSummary } from "../queries/use-overdue-summary";

export function OverdueSummaryCard({
  client,
  onUnauthorized,
}: {
  client: ApiClient;
  onUnauthorized: () => void;
}) {
  const { data, error, isPending, isError, isFetching, refetch } =
    useOverdueSummary(client, onUnauthorized);

  const overdueCents =
    data?.items.reduce((total, item) => total + item.overdueCents, 0) ?? 0;

  return (
    <section
      aria-labelledby="overdue-summary-title"
      className="min-w-0 rounded-[22px] border border-[#F5E7E7] bg-[#FFF4F4] px-6 py-5 text-[#C41D0D] dark:border-red-900 dark:bg-red-950 dark:text-red-200"
    >
      <h2
        id="overdue-summary-title"
        className="flex items-center gap-2 text-sm font-semibold"
      >
        <span
          aria-hidden="true"
          className="h-2 w-2 shrink-0 rounded-full bg-[#F04438] ring-4 ring-[#FEE0DC] dark:ring-red-900"
        />
        Clientes em atraso
      </h2>
      {isPending ? (
        <p role="status" className="mt-3 text-sm">
          Carregando clientes em atraso.
        </p>
      ) : null}
      {isError ? (
        <div role="alert" className="mt-3 text-sm">
          <p>Não foi possível carregar os clientes em atraso.</p>
          <p className="mt-1">{getFailureReason(error)}</p>
          <button
            type="button"
            disabled={isFetching}
            onClick={() => void refetch()}
            className="mt-2 rounded-lg border border-current px-3 py-1.5 font-medium disabled:opacity-60"
          >
            Tentar novamente
          </button>
        </div>
      ) : null}
      {data ? (
        <>
          <p className="mt-3 text-4xl leading-none font-bold tabular-nums">
            {data.items.length}
          </p>
          <p className="mt-2 text-sm tabular-nums">
            {formatCents(overdueCents)} em títulos vencidos
          </p>
        </>
      ) : null}
    </section>
  );
}
