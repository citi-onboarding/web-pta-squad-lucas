import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";
import { formatCents } from "@/shared/lib/format-cents";
import { formatRecifeDay } from "@/shared/lib/format-recife-day";

import { useChurnRisk } from "../queries/churn-risk-queries";
import type { ChurnRiskItem } from "../types/churn-risk";

const tones = {
  high: "border-[#f4dfdc] bg-[#fef4f2] text-[#a22017] dark:border-red-900 dark:bg-red-950 dark:text-red-100",
  medium:
    "border-[#f2e6d4] bg-[#fff8ec] text-[#814600] dark:border-amber-900 dark:bg-amber-950 dark:text-amber-100",
  contacted:
    "border-[#e1e6fa] bg-[#f2f5ff] text-[#22336a] dark:border-indigo-900 dark:bg-indigo-950 dark:text-indigo-100",
};

function Summary({
  label,
  count,
  detail,
  tone,
}: {
  label: string;
  count: number;
  detail: string;
  tone: keyof typeof tones;
}) {
  return (
    <section
      aria-label={label}
      className={`rounded-3xl border px-6 py-5 ${tones[tone]}`}
    >
      <h2 className="flex items-center gap-2 font-semibold">
        <span aria-hidden="true" className="size-2.5 rounded-full bg-current" />
        {label}
      </h2>
      <p
        aria-live={tone === "contacted" ? "polite" : undefined}
        className="mt-2 text-4xl font-bold tabular-nums"
      >
        {count}
      </p>
      <p className="mt-1 text-sm">{detail}</p>
    </section>
  );
}

const inputClass =
  "min-w-0 rounded-2xl border border-slate-300 bg-white px-4 py-3 text-[#0e1b3d] dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100";
const columns = [
  "Cliente",
  "Vendedor",
  "Risco",
  "Motivo principal",
  "Última compra",
  "Fat. 12 meses",
  "Contato",
];

function calendarDay(date: string | null) {
  return date ? date.split("-").reverse().join("/") : "—";
}

function matchText(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .trim()
    .toLocaleLowerCase("pt-BR");
}

function summarize(items: ChurnRiskItem[], band: ChurnRiskItem["band"]) {
  const matching = items.filter((item) => item.band === band);
  return {
    count: matching.length,
    detail: `${formatCents(matching.reduce((sum, item) => sum + item.revenue12mCents, 0))} em faturamento de 12 meses`,
  };
}

function RiskTable({
  items,
  busy,
  changeContact,
}: {
  items: ChurnRiskItem[];
  busy: boolean;
  changeContact: (item: ChurnRiskItem) => void;
}) {
  return (
    <div
      className="overflow-x-auto"
      tabIndex={0}
      role="region"
      aria-label="Tabela de risco com rolagem horizontal"
    >
      <table
        className="w-full min-w-[880px] border-collapse text-left text-sm"
        aria-label="Clientes em risco"
      >
        <thead className="bg-slate-50 text-[#4a5672] dark:bg-zinc-800 dark:text-zinc-200">
          <tr>
            {columns.map((column) => (
              <th key={column} scope="col" className="px-4 py-3 font-semibold">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr
              key={item.customerId}
              className="border-t border-slate-200 align-middle dark:border-zinc-700"
            >
              <th scope="row" className="min-w-36 px-4 py-4">
                <Link
                  className="font-bold hover:underline"
                  to={`/clientes/${item.customerId}`}
                >
                  {item.customerName}
                </Link>
                <span className="block text-xs text-[#4a5672] dark:text-zinc-300">
                  {item.customerCode}
                </span>
              </th>
              <td className="px-4 py-4 font-medium">
                {item.seller?.name ?? "—"}
              </td>
              <td className="px-4 py-4">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-semibold ${item.band === "HIGH" ? tones.high : tones.medium}`}
                >
                  <span
                    aria-hidden="true"
                    className="size-1.5 shrink-0 rounded-full bg-current"
                  />
                  {item.band === "HIGH" ? "Alto" : "Médio"}
                </span>
              </td>
              <td className="min-w-44 px-4 py-4 font-bold text-[#4a5672] dark:text-zinc-200">
                {item.mainReason}
              </td>
              <td className="px-4 py-4 whitespace-nowrap">
                {calendarDay(item.lastPurchaseDate)}
              </td>
              <td className="px-4 py-4 font-semibold whitespace-nowrap">
                {formatCents(item.revenue12mCents)}
              </td>
              <td className="min-w-44 px-4 py-4">
                {item.contact ? (
                  <>
                    <p className="font-semibold text-[#067647] dark:text-emerald-300">
                      <span aria-hidden="true">✓ </span>Contato registrado
                    </p>
                    <p className="text-[#4a5672] dark:text-zinc-300">{`${formatRecifeDay(item.contact.contactedAt)} · ${item.contact.recordedBy.name}`}</p>
                  </>
                ) : null}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => changeContact(item)}
                  className={
                    item.contact
                      ? "mt-1 font-semibold underline underline-offset-2 disabled:opacity-60"
                      : "rounded-2xl border border-slate-300 px-3 py-2 font-semibold whitespace-nowrap shadow-xs hover:bg-slate-50 disabled:opacity-60 dark:border-zinc-600 dark:hover:bg-zinc-800"
                  }
                >
                  {item.contact ? "Desfazer" : "Vendedor já ligou"}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ChurnRiskPage({
  client,
  viewerId,
  sellerView,
  syncBadge,
  onUnauthorized,
}: {
  client: ApiClient;
  viewerId: string;
  sellerView: boolean;
  syncBadge: ReactNode;
  onUnauthorized: () => void;
}) {
  const [sellerId, setSellerId] = useState("");
  const [segment, setSegment] = useState("");
  const [search, setSearch] = useState("");
  const { list, contact } = useChurnRisk(client, viewerId, sellerId, segment);
  const listError = list.error;
  const contactError = contact.error;
  useEffect(() => {
    if (
      [listError, contactError].some(
        (error) => error instanceof ApiError && error.status === 401,
      )
    ) {
      onUnauthorized();
    }
  }, [listError, contactError, onUnauthorized]);

  const term = matchText(search);
  const items = (list.data?.items ?? []).filter(
    (item) =>
      !term ||
      [item.customerName, item.customerCode].some((value) =>
        matchText(value).includes(term),
      ),
  );
  const recalculatedAt = list.data?.calculatedAt;

  return (
    <div className="space-y-5 text-[#0e1b3d] dark:text-zinc-100">
      <header className="flex flex-col gap-3 sm:flex-row sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Clientes em risco
          </h1>
          <p className="mt-1 text-[#4a5672] dark:text-zinc-300">
            {sellerView
              ? "Risco alto e médio de deixar de comprar na sua carteira."
              : "Risco alto e médio de deixar de comprar, de todas as carteiras."}
            {recalculatedAt
              ? ` Recalculado toda semana (último: ${formatRecifeDay(recalculatedAt)}).`
              : ""}
          </p>
        </div>
        <div className="self-start sm:shrink-0">{syncBadge}</div>
      </header>
      {list.isError ? (
        <div className="rounded-2xl border border-slate-300 p-4 dark:border-zinc-700">
          <p role="alert">Não foi possível carregar os clientes em risco.</p>
          <button
            type="button"
            className="mt-2 font-semibold underline"
            onClick={() => void list.refetch()}
          >
            Tentar novamente
          </button>
        </div>
      ) : null}
      {list.isPending ? (
        <p role="status">Carregando clientes em risco…</p>
      ) : null}
      {list.data && !list.isError ? (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            <Summary
              label="Risco alto"
              tone="high"
              {...summarize(items, "HIGH")}
            />
            <Summary
              label="Risco médio"
              tone="medium"
              {...summarize(items, "MEDIUM")}
            />
            <Summary
              label="Já contatados"
              tone="contacted"
              count={items.filter((item) => item.contact !== null).length}
              detail={`de ${items.length} ${items.length === 1 ? "cliente" : "clientes"} nesta semana`}
            />
          </div>
          <div className="min-w-0 rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-zinc-700 dark:bg-zinc-900">
            <div className="grid gap-3 p-4 sm:grid-cols-[2fr_1fr_1fr]">
              <div className="relative min-w-0">
                <svg
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-slate-500 dark:text-zinc-400"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                >
                  <circle cx="10.5" cy="10.5" r="6.5" />
                  <path d="m16 16 4.5 4.5" />
                </svg>
                <input
                  className={`w-full pl-10 ${inputClass}`}
                  aria-label="Buscar cliente"
                  type="search"
                  placeholder="Buscar cliente"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>
              {!sellerView ? (
                <select
                  className={inputClass}
                  aria-label="Carteira"
                  value={sellerId}
                  onChange={(event) => setSellerId(event.target.value)}
                >
                  <option value="">Todas as carteiras</option>
                  {list.data.sellers.map((seller) => (
                    <option key={seller.id} value={seller.id}>
                      {seller.name}
                    </option>
                  ))}
                </select>
              ) : null}
              <select
                className={inputClass}
                aria-label="Segmento"
                value={segment}
                onChange={(event) => setSegment(event.target.value)}
              >
                <option value="">Todos os segmentos</option>
                {list.data.segments.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>
            {contact.isError ? (
              <p role="alert" className="px-4 pb-3">
                Não foi possível atualizar o registro de contato. Tente
                novamente.
              </p>
            ) : null}
            {items.length > 0 ? (
              <RiskTable
                items={items}
                busy={contact.isPending}
                changeContact={(item) =>
                  contact.mutate({
                    customerCode: item.customerCode,
                    undo: item.contact !== null,
                  })
                }
              />
            ) : (
              <p
                role="status"
                className="border-t border-slate-200 p-6 dark:border-zinc-700"
              >
                Nenhum cliente em risco encontrado.
              </p>
            )}
          </div>
        </>
      ) : null}
    </div>
  );
}
