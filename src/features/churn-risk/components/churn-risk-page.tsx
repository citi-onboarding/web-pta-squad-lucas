import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { LineIcon } from "@/shared/components/line-icon";
import type { LineIconName } from "@/shared/components/line-icon";
import { SearchField } from "@/shared/components/search-field";
import { SectionHeader } from "@/shared/components/section-header";
import { selectClass } from "@/shared/components/toolbar-controls";
import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";
import { formatCents } from "@/shared/lib/format-cents";
import { formatRecifeDay } from "@/shared/lib/format-recife-day";

import { useChurnRisk } from "../queries/churn-risk-queries";
import type { ChurnRiskItem } from "../types/churn-risk";

const riskBands = {
  HIGH: { label: "Alto", dot: "bg-danger" },
  MEDIUM: { label: "Médio", dot: "bg-brand-amber" },
};

function Summary({
  label,
  count,
  detail,
  icon,
  announceCount = false,
}: {
  label: string;
  count: number;
  detail: string;
  icon: LineIconName;
  announceCount?: boolean;
}) {
  return (
    <section aria-label={label} className="min-w-0 px-6 py-5">
      <h2 className="text-text-secondary flex items-center gap-2 text-sm">
        <LineIcon name={icon} />
        {label}
      </h2>
      <p
        aria-live={announceCount ? "polite" : undefined}
        className="text-brand-navy mt-2 text-[32px] leading-10 font-medium tabular-nums"
      >
        {count}
      </p>
      <p className="text-text-secondary mt-0.5 text-xs">{detail}</p>
    </section>
  );
}

const columns = [
  "Cliente",
  "Vendedor",
  "Risco",
  "Motivo principal",
  "Última compra",
  "Faturamento em 12 meses",
  "Contato",
];

const cell = "px-4 py-3 align-middle";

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
  const navigate = useNavigate();

  return (
    <div
      className="focus-visible:outline-brand-navy relative overflow-x-auto focus-visible:outline-2 focus-visible:-outline-offset-2"
      tabIndex={0}
      role="region"
      aria-label="Tabela de risco com rolagem horizontal"
    >
      <table
        className="w-full min-w-[880px] text-left text-sm"
        aria-label="Clientes em risco"
      >
        <thead className="border-border-default bg-surface-table-head text-text-secondary border-b text-xs">
          <tr>
            {columns.map((column) => (
              <th
                key={column}
                scope="col"
                className={`px-4 py-2.5 font-medium ${column === "Faturamento em 12 meses" ? "text-right" : ""}`}
              >
                {column}
              </th>
            ))}
            <th className="w-10" scope="col">
              <span className="sr-only">Abrir cliente</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => {
            const to = `/clientes/${item.customerId}`;
            const band = riskBands[item.band];
            return (
              <tr
                key={item.customerId}
                className="border-border-default hover:bg-surface-hover focus-within:bg-surface-hover group h-14 cursor-pointer border-b transition-colors last:border-b-0 motion-reduce:transition-none"
                onClick={(event) => {
                  // The native link provides keyboard navigation; the row widens its click target.
                  if (
                    event.target instanceof Element &&
                    !event.target.closest("a, button")
                  ) {
                    void navigate(to);
                  }
                }}
              >
                <th scope="row" className={`${cell} min-w-36 font-normal`}>
                  <Link
                    className="focus-visible:outline-brand-navy block rounded font-medium focus-visible:outline-2 focus-visible:outline-offset-2"
                    to={to}
                  >
                    {item.customerName}
                  </Link>
                  <span className="text-text-secondary block font-mono text-xs tabular-nums">
                    {item.customerCode}
                  </span>
                </th>
                <td className={cell}>{item.seller?.name ?? "Sem carteira"}</td>
                <td className={cell}>
                  <span className="inline-flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className={`size-1.5 shrink-0 rounded-full ${band.dot}`}
                    />
                    {band.label}
                  </span>
                </td>
                <td className={`${cell} min-w-44`}>{item.mainReason}</td>
                <td className={`${cell} whitespace-nowrap tabular-nums`}>
                  {calendarDay(item.lastPurchaseDate)}
                </td>
                <td
                  className={`${cell} text-right font-semibold whitespace-nowrap tabular-nums`}
                >
                  {formatCents(item.revenue12mCents)}
                </td>
                <td className={`${cell} min-w-44`}>
                  {item.contact ? (
                    <>
                      <p className="text-success font-semibold">
                        <span aria-hidden="true">✓ </span>Contato registrado
                      </p>
                      <p className="text-text-secondary">{`${formatRecifeDay(item.contact.contactedAt)} · ${item.contact.recordedBy.name}`}</p>
                    </>
                  ) : null}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => changeContact(item)}
                    className={
                      item.contact
                        ? "mt-1 font-semibold underline underline-offset-2 disabled:opacity-60"
                        : "border-border-default bg-surface-card hover:bg-surface-hover rounded-md border px-3 py-2 font-semibold whitespace-nowrap disabled:opacity-60"
                    }
                  >
                    {item.contact ? "Desfazer" : "Vendedor já ligou"}
                  </button>
                </td>
                <td className="pr-4 text-right">
                  <svg
                    aria-hidden="true"
                    className="text-text-muted group-hover:text-brand-navy inline h-4 w-4 transition-[transform,color] group-hover:translate-x-0.5 motion-reduce:transition-none"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.75"
                    viewBox="0 0 24 24"
                  >
                    <path d="m9 6 6 6-6 6" />
                  </svg>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function ChurnRiskPage({
  client,
  viewerId,
  sellerView,
  onUnauthorized,
}: {
  client: ApiClient;
  viewerId: string;
  sellerView: boolean;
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
    <div className="text-text-primary space-y-5">
      <header className="flex flex-col gap-3 sm:flex-row sm:justify-between">
        <div>
          <h1 className="text-brand-navy text-[2.0625rem] leading-tight font-semibold tracking-tight">
            Clientes em risco
          </h1>
          <p className="text-text-secondary mt-1">
            {sellerView
              ? "Risco alto e médio de deixar de comprar na sua carteira."
              : "Risco alto e médio de deixar de comprar, de todas as carteiras."}
            {recalculatedAt
              ? ` Recalculado toda semana (último: ${formatRecifeDay(recalculatedAt)}).`
              : ""}
          </p>
        </div>
      </header>
      {list.isError ? (
        <div className="border-border-default bg-surface-card rounded-lg border p-4">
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
          <div className="border-border-default divide-border-default bg-surface-card grid divide-y overflow-hidden rounded-lg border sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <Summary
              label="Risco alto"
              icon="triangleAlert"
              {...summarize(items, "HIGH")}
            />
            <Summary
              label="Risco médio"
              icon="users"
              {...summarize(items, "MEDIUM")}
            />
            <Summary
              label="Já contatados"
              icon="fileCheck"
              announceCount
              count={items.filter((item) => item.contact !== null).length}
              detail={`de ${items.length} ${items.length === 1 ? "cliente" : "clientes"} nesta semana`}
            />
          </div>
          <div className="border-border-default bg-surface-card min-w-0 overflow-hidden rounded-lg border">
            <SectionHeader icon="users" title="Clientes com risco de perda" />
            <div className="border-border-default flex flex-col gap-3 border-b px-4 py-2.5 sm:flex-row sm:flex-wrap sm:items-center">
              <SearchField
                label="Buscar cliente"
                value={search}
                onChange={setSearch}
              />
              {!sellerView ? (
                <select
                  className={`min-w-0 ${selectClass}`}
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
                className={`min-w-0 ${selectClass}`}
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
              <p role="status" className="text-text-muted p-6 text-sm">
                Nenhum cliente em risco encontrado.
              </p>
            )}
          </div>
        </>
      ) : null}
    </div>
  );
}
