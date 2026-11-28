import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";

import { ApiError } from "@/shared/lib/api/errors";
import type { ApiClient } from "@/shared/lib/api/create-client";

import { formatDateTime } from "../lib/format-date-time";
import {
  getCountsLabel,
  getKindLabel,
  getResultLabel,
  truncateErrorDetail,
} from "../lib/sync-run-labels";
import { syncRunsQueryOptions } from "../queries/sync-runs-query";

type SyncRunsTableProps = {
  client: ApiClient;
  onTokenRejected: () => void;
};

export function SyncRunsTable({ client, onTokenRejected }: SyncRunsTableProps) {
  const { data, error, isError, refetch } = useQuery(
    syncRunsQueryOptions(client),
  );
  const rejected = error instanceof ApiError && error.status === 401;

  useEffect(() => {
    if (rejected) {
      onTokenRejected();
    }
  }, [rejected, onTokenRejected]);

  if (rejected) {
    return null;
  }

  if (isError) {
    return (
      <div className="mt-6">
        <p role="alert">Não foi possível carregar as execuções.</p>
        <button
          className="mt-3 rounded-full border border-zinc-300 px-4 py-2 text-sm font-medium dark:border-zinc-700"
          onClick={() => void refetch()}
          type="button"
        >
          Tentar novamente
        </button>
      </div>
    );
  }

  if (!data) {
    return (
      <p className="mt-6" role="status">
        Carregando execuções…
      </p>
    );
  }

  if (data.length === 0) {
    return <p className="mt-6">Nenhuma execução registrada.</p>;
  }

  return (
    <table className="mt-6 w-full border-collapse text-left text-sm">
      <caption className="sr-only">
        Execuções da sincronização com o ERP
      </caption>
      <thead>
        <tr className="border-b border-zinc-300 dark:border-zinc-700">
          <th className="py-2 pr-4 font-semibold" scope="col">
            Início
          </th>
          <th className="py-2 pr-4 font-semibold" scope="col">
            Tipo
          </th>
          <th className="py-2 pr-4 font-semibold" scope="col">
            Resultado
          </th>
          <th className="py-2 font-semibold" scope="col">
            Detalhe
          </th>
        </tr>
      </thead>
      <tbody>
        {data.map((run) => (
          <tr
            className="border-b border-zinc-200 align-top dark:border-zinc-800"
            key={run.id}
          >
            <td className="py-2 pr-4">{formatDateTime(run.startedAt)}</td>
            <td className="py-2 pr-4">{getKindLabel(run.kind)}</td>
            <td className="py-2 pr-4">{getResultLabel(run.result)}</td>
            <td className="py-2">
              <span>{getCountsLabel(run.recordsRead, run.recordsChanged)}</span>
              {run.errorDetail ? (
                <span className="mt-1 block break-words whitespace-pre-wrap text-zinc-600 dark:text-zinc-400">
                  {truncateErrorDetail(run.errorDetail)}
                </span>
              ) : null}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
