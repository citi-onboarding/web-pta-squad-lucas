import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { MetricGroup } from "@/shared/components/metric-group";
import { SearchField } from "@/shared/components/search-field";
import { SectionHeader } from "@/shared/components/section-header";
import { selectClass } from "@/shared/components/toolbar-controls";
import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";
import { formatCalendarDay } from "@/shared/lib/calendar-day";
import { getFailureReason } from "@/shared/lib/get-failure-reason";

import { contractsQueryOptions } from "../queries/contracts-query";
import { statusText } from "../lib/status-text";

// The dot repeats what the text beside it says.
const statusDots = {
  EXPIRED: "bg-danger",
  NOTICE_OVERDUE: "bg-danger",
  NOTIFY_BY: "bg-brand-amber",
  ON_TRACK: "bg-success",
} as const;

// One indicator per status the server computes: nothing is recalculated here.
const indicators = [
  { kind: "EXPIRED", label: "Contratos vencidos", icon: "fileX" },
  { kind: "NOTICE_OVERDUE", label: "Avisos vencidos", icon: "triangleAlert" },
  { kind: "NOTIFY_BY", label: "Próximos avisos", icon: "calendarClock" },
  { kind: "ON_TRACK", label: "Em dia", icon: "fileCheck" },
] as const;

// Named like the legend; the dates of "Avisar até" vary from row to row.
const statusFilters = {
  EXPIRED: "Vencido",
  NOTICE_OVERDUE: "Prazo de aviso vencido",
  NOTIFY_BY: "Avisar até a data limite",
  ON_TRACK: "Em dia",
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

const cell = "px-4 py-3 align-top";
const head = "px-4 py-2.5 font-medium";

type ContractsPageProps = {
  client: ApiClient;
  onUnauthorized: () => void;
};

export function ContractsPage({ client, onUnauthorized }: ContractsPageProps) {
  const { data, error, isPending, isError, refetch } = useQuery(
    contractsQueryOptions(client),
  );

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  // Both only hide rows: the order and the statuses stay as the server sent.
  const query = searchTerm.trim().toLowerCase();
  const visibleContracts = (data ?? []).filter(
    ({ customer, number, status }) =>
      (!statusFilter || status.kind === statusFilter) &&
      [customer.name, customer.code, number].some((text) =>
        text.toLowerCase().includes(query),
      ),
  );
  const total = `${data?.length ?? 0} ${data?.length === 1 ? "contrato" : "contratos"}`;

  // Reported once per failure so the application checks the session again.
  useEffect(() => {
    if (error instanceof ApiError && error.status === 401) {
      onUnauthorized();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [error]);

  return (
    <div data-surface="tinted">
      <div>
        <h1 className="text-brand-navy text-3xl font-semibold tracking-tight">
          Contratos e avisos
        </h1>
        <p className="text-text-secondary mt-1 text-sm">
          Acompanhe a vigência dos contratos e os prazos de notificação.
        </p>
      </div>

      {isPending ? (
        <>
          <p className="sr-only" role="status">
            Carregando contratos…
          </p>
          <div
            aria-hidden="true"
            className="animate-pulse motion-reduce:animate-none"
          >
            <div className="border-border-default divide-border-default bg-surface-card mt-8 grid grid-cols-1 rounded-lg border sm:grid-cols-2 lg:grid-cols-4 lg:divide-x">
              {indicators.map(({ kind }) => (
                <div className="px-6 py-5" key={kind}>
                  <div className="bg-surface-track h-4 w-28 rounded" />
                  <div className="bg-surface-track mt-3 h-8 w-12 rounded" />
                </div>
              ))}
            </div>
            <div className="border-border-default bg-surface-card mt-8 overflow-hidden rounded-lg border">
              <div className="bg-surface-institutional h-[50px]" />
              <div className="bg-surface-table-head h-9" />
              {[0, 1, 2, 3].map((row) => (
                <div
                  className="border-border-default flex h-16 items-center justify-between border-t px-4"
                  key={row}
                >
                  <div className="bg-surface-track h-4 w-52 rounded" />
                  <div className="bg-surface-track h-4 w-24 rounded" />
                  <div className="bg-surface-track h-4 w-20 rounded" />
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
          <p className="font-medium">Não foi possível carregar os contratos.</p>
          <p className="mt-1">{getFailureReason(error)}</p>
          <button
            className="mt-3 rounded-lg border border-current px-3 py-1.5 font-medium"
            onClick={() => void refetch()}
            type="button"
          >
            Tentar novamente
          </button>
        </div>
      ) : null}

      {data?.length === 0 ? (
        <p className="border-border-default text-text-muted bg-surface-card mt-8 rounded-lg border p-6 text-sm">
          Nenhum contrato cadastrado.
        </p>
      ) : null}

      {data && data.length > 0 ? (
        <div aria-busy={false}>
          <MetricGroup
            metrics={indicators.map(({ kind, label, icon }) => ({
              label,
              icon,
              value: String(
                data.filter((contract) => contract.status.kind === kind).length,
              ),
            }))}
          />

          <div className="border-border-default bg-surface-card mt-8 overflow-hidden rounded-lg border">
            <SectionHeader
              aside={
                visibleContracts.length === data.length
                  ? total
                  : `${visibleContracts.length} de ${total}`
              }
              icon="fileText"
              title="Contratos de fornecimento"
            />
            <div className="border-border-default flex flex-col gap-3 border-b px-4 py-2.5 sm:flex-row sm:items-center">
              <SearchField
                label="Buscar cliente ou contrato"
                onChange={setSearchTerm}
                value={searchTerm}
              />
              <select
                aria-label="Situação"
                className={selectClass}
                onChange={(event) => setStatusFilter(event.target.value)}
                value={statusFilter}
              >
                <option value="">Todas as situações</option>
                {Object.entries(statusFilters).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div
              aria-label="Tabela de contratos"
              className="relative overflow-x-auto"
              role="region"
              tabIndex={0}
            >
              <table className="w-full min-w-3xl text-left text-sm">
                <caption className="sr-only">Contratos de fornecimento</caption>
                <thead className="border-border-default bg-surface-table-head text-text-secondary border-b text-xs">
                  <tr>
                    <th className={head} scope="col">
                      Cliente
                    </th>
                    <th className={head} scope="col">
                      Contrato
                    </th>
                    <th className={head} scope="col">
                      Fim da vigência
                    </th>
                    <th className={`${head} text-right`} scope="col">
                      Aviso prévio
                    </th>
                    <th className={head} scope="col">
                      Data limite
                    </th>
                    <th className={head} scope="col">
                      Situação
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visibleContracts.map((contract) => (
                    <tr
                      className="border-border-default hover:bg-surface-hover text-text-primary border-b transition-colors last:border-b-0 motion-reduce:transition-none"
                      key={contract.id}
                    >
                      <td className={cell}>
                        <span className="block font-medium">
                          {contract.customer.name}
                        </span>{" "}
                        <span className="text-text-secondary block font-mono text-xs">
                          {contract.customer.code}
                        </span>
                      </td>
                      <td className={cell}>
                        <span className="block font-mono whitespace-nowrap">
                          {contract.number}
                        </span>
                        {contract.autoRenew || contract.hasAmendment ? (
                          <span className="text-text-secondary flex flex-wrap gap-x-2 text-xs">
                            {contract.autoRenew ? (
                              <span>renov. automática</span>
                            ) : null}
                            {contract.hasAmendment ? (
                              <span>com aditivo</span>
                            ) : null}
                          </span>
                        ) : null}
                      </td>
                      <td className={`${cell} tabular-nums`}>
                        {formatCalendarDay(contract.endDate)}
                      </td>
                      <td
                        className={`${cell} text-right whitespace-nowrap tabular-nums`}
                      >
                        {contract.noticeDays} dias
                      </td>
                      <td className={`${cell} font-semibold tabular-nums`}>
                        {formatCalendarDay(contract.noticeDeadline)}
                      </td>
                      <td className={cell}>
                        <span className="inline-flex items-baseline gap-2 tabular-nums">
                          <span
                            aria-hidden="true"
                            className={`h-1.5 w-1.5 shrink-0 -translate-y-px rounded-full ${statusDots[contract.status.kind]}`}
                          />
                          {statusText(contract)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {visibleContracts.length === 0 ? (
              <p
                className="animate-results-in border-border-default text-text-muted border-t p-6 text-sm motion-reduce:animate-none"
                role="status"
              >
                Nenhum contrato encontrado.
              </p>
            ) : null}
          </div>

          <details className="group text-text-secondary mt-4 text-sm">
            <summary className="hover:text-brand-navy inline-flex cursor-pointer list-none items-center gap-2 py-1 font-medium [&::-webkit-details-marker]:hidden">
              <svg
                aria-hidden="true"
                className="h-4 w-4 transition-transform duration-200 group-open:rotate-90 motion-reduce:transition-none"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.6"
                viewBox="0 0 24 24"
              >
                <path d="m9 6 6 6-6 6" />
              </svg>
              Entenda as situações dos contratos
            </summary>
            <div className="animate-results-in border-border-default bg-surface-card mt-2 rounded-lg border p-4 motion-reduce:animate-none">
              <ul aria-label="Legenda das situações" className="space-y-1.5">
                {legend.map(([term, meaning]) => (
                  <li key={term}>
                    <strong className="text-text-primary font-medium">
                      {term}
                    </strong>
                    : {meaning}
                  </li>
                ))}
              </ul>
              <p className="border-border-default mt-3 border-t pt-3">
                Data limite = fim da vigência − aviso prévio. Os contratos são
                ordenados pela data limite de aviso mais próxima.
              </p>
            </div>
          </details>
        </div>
      ) : null}
    </div>
  );
}
