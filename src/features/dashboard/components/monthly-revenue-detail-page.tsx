import { Link } from "react-router-dom";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { monthName } from "../lib/monthly-revenue-format";
import { useMonthlyRevenueDetail } from "../queries/use-monthly-revenue";
import { MonthlyRevenueDetail } from "./monthly-revenue-detail";
import { RevenueError } from "./monthly-revenue-view";

const monthKeyPattern = /^\d{4}-(0[1-9]|1[0-2])$/;

export function MonthlyRevenueDetailPage({
  client,
  month,
  onUnauthorized,
}: {
  client: ApiClient;
  month: string;
  onUnauthorized: () => void;
}) {
  const isValidMonth = monthKeyPattern.test(month);
  const detail = useMonthlyRevenueDetail(
    client,
    isValidMonth ? month : null,
    onUnauthorized,
  );
  const label = isValidMonth ? monthName(month) : month;

  return (
    <main
      className="mx-auto flex w-full max-w-5xl min-w-0 flex-col gap-6 px-4 py-8"
      data-surface="tinted"
    >
      <Link
        className="text-text-secondary hover:text-brand-navy hover:bg-surface-hover focus-visible:outline-brand-navy -ml-2 inline-flex items-center gap-1.5 self-start rounded-md px-2 py-1 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 motion-reduce:transition-none"
        to="/painel?aba=evolucao"
      >
        <svg
          aria-hidden="true"
          className="h-4 w-4"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.75"
          viewBox="0 0 24 24"
        >
          <path d="m12 19-7-7 7-7M19 12H5" />
        </svg>
        Voltar para evolução mensal
      </Link>

      <h1 className="sr-only">Detalhes de {label}</h1>

      {!isValidMonth ? (
        <div
          role="alert"
          className="rounded-card border border-red-200 bg-red-50 p-4 text-sm text-red-900"
        >
          Mês inválido. Volte para a evolução mensal e selecione um mês no
          gráfico.
        </div>
      ) : null}

      {isValidMonth && detail.isPending ? (
        <p role="status" className="text-text-secondary text-sm">
          Carregando detalhes de {label}…
        </p>
      ) : null}

      {isValidMonth && detail.isError ? (
        <RevenueError
          message={`Não foi possível carregar os detalhes de ${label}.`}
          error={detail.error}
          pending={detail.isFetching}
          onRetry={() => void detail.refetch()}
        />
      ) : null}

      {detail.data ? <MonthlyRevenueDetail detail={detail.data} /> : null}
    </main>
  );
}
