import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";
import { formatCalendarDay } from "@/shared/lib/calendar-day";
import { getFailureReason } from "@/shared/lib/get-failure-reason";

import { contractsQueryOptions } from "../queries/contracts-query";
import { statusText } from "../lib/status-text";

const chip =
  "inline-block rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap";
const neutralChip = `${chip} border-zinc-300 bg-zinc-100 text-zinc-800 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-200`;
const statusChips = {
  EXPIRED:
    "border-red-300 bg-red-50 text-red-900 dark:border-red-700 dark:bg-red-950 dark:text-red-100",
  NOTICE_OVERDUE:
    "border-amber-400 bg-amber-50 text-amber-950 dark:border-amber-600 dark:bg-amber-950 dark:text-amber-100",
  NOTIFY_BY:
    "border-yellow-400 bg-yellow-50 text-yellow-950 dark:border-yellow-600 dark:bg-yellow-950 dark:text-yellow-100",
  ON_TRACK:
    "border-green-300 bg-green-50 text-green-900 dark:border-green-700 dark:bg-green-950 dark:text-green-100",
} as const;

const legend = [
  ["Em dia", "mais de 30 dias para a data limite de aviso."],
  ["Avisar até [data]", "30 dias ou menos para a data limite de aviso."],
  [
    "Prazo de aviso vencido",
    "a data limite de aviso passou e a vigência ainda não terminou.",
  ],
  ["Vencido", "a vigência terminou."],
] as const;

const cell = "px-3 py-2 align-top";

type ContractsPageProps = {
  client: ApiClient;
  onUnauthorized: () => void;
};

export function ContractsPage({ client, onUnauthorized }: ContractsPageProps) {
  const { data, error, isPending, isError, refetch } = useQuery(
    contractsQueryOptions(client),
  );

  // Reported once per failure so the application checks the session again.
  useEffect(() => {
    if (error instanceof ApiError && error.status === 401) {
      onUnauthorized();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [error]);

  return (
    <div>
      <h1 className="text-2xl font-semibold text-zinc-950 dark:text-zinc-50">
        Contratos de fornecimento
      </h1>
      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
        Ordenados pela data limite de aviso mais próxima. Data limite = fim da
        vigência − aviso prévio.
      </p>

      {isPending ? (
        <p className="mt-6" role="status">
          Carregando contratos…
        </p>
      ) : null}

      {isError ? (
        <div className="mt-6 text-red-800 dark:text-red-300" role="alert">
          <p>Não foi possível carregar os contratos.</p>
          <p>{getFailureReason(error)}</p>
          <button
            className="mt-3 rounded border border-current px-3 py-1 font-medium"
            onClick={() => void refetch()}
            type="button"
          >
            Tentar novamente
          </button>
        </div>
      ) : null}

      {data?.length === 0 ? (
        <p className="mt-6">Nenhum contrato cadastrado.</p>
      ) : null}

      {data && data.length > 0 ? (
        <>
          <div
            aria-label="Tabela de contratos"
            className="mt-6 overflow-x-auto"
            role="region"
            tabIndex={0}
          >
            <table className="w-full min-w-3xl text-left text-sm">
              <caption className="sr-only">Contratos de fornecimento</caption>
              <thead className="border-b border-zinc-300 dark:border-zinc-700">
                <tr>
                  <th className={cell} scope="col">
                    Cliente
                  </th>
                  <th className={cell} scope="col">
                    Contrato
                  </th>
                  <th className={cell} scope="col">
                    Fim da vigência
                  </th>
                  <th className={`${cell} text-right`} scope="col">
                    Aviso prévio
                  </th>
                  <th className={cell} scope="col">
                    Data limite
                  </th>
                  <th className={cell} scope="col">
                    Situação
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.map((contract) => (
                  <tr
                    className="border-b border-zinc-200 dark:border-zinc-800"
                    key={contract.id}
                  >
                    <td className={cell}>
                      <strong>{contract.customer.name}</strong>{" "}
                      <span className="font-mono text-xs">
                        {contract.customer.code}
                      </span>
                    </td>
                    <td className={cell}>
                      <span className="font-mono">{contract.number}</span>
                      {contract.hasAmendment ? (
                        <>
                          {" "}
                          <span className={neutralChip}>com aditivo</span>
                        </>
                      ) : null}
                      {contract.autoRenew ? (
                        <>
                          {" "}
                          <span className={neutralChip}>renov. automática</span>
                        </>
                      ) : null}
                    </td>
                    <td className={cell}>
                      {formatCalendarDay(contract.endDate)}
                    </td>
                    <td className={`${cell} text-right`}>
                      {contract.noticeDays} dias
                    </td>
                    <td className={cell}>
                      {formatCalendarDay(contract.noticeDeadline)}
                    </td>
                    <td className={cell}>
                      <span
                        className={`${chip} ${statusChips[contract.status.kind]}`}
                      >
                        {statusText(contract)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul
            aria-label="Legenda das situações"
            className="mt-6 space-y-1 text-sm"
          >
            {legend.map(([term, meaning]) => (
              <li key={term}>
                <strong>{term}</strong>: {meaning}
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </div>
  );
}
