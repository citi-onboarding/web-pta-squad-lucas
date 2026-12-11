import { useId } from "react";

import { SectionHeader } from "@/shared/components/section-header";
import { formatCents } from "@/shared/lib/format-cents";

import { formatForwardedAt } from "../lib/finance-texts";
import { canRetrySend, isApproved } from "../lib/send-recovery";
import type { FinanceQueueEntry } from "../types/finance-queue";
import { amount, dangerButton, primaryButton } from "./styles";

// The order's value split at the available limit. Drawn only with both amounts
// of the block; a limit already used up leaves the whole order above it.
function LimitBar({
  totalCents,
  availableCreditCents,
  excessCents,
}: {
  totalCents: number;
  availableCreditCents: number;
  excessCents: number;
}) {
  const within = Math.max(Math.min(availableCreditCents, totalCents), 0);
  const share = totalCents > 0 ? (within / totalCents) * 100 : 0;

  return (
    <div>
      <div
        aria-label={`Dentro do limite ${formatCents(within)}, excedente ${formatCents(excessCents)}`}
        className="bg-danger flex h-3 overflow-hidden rounded-full"
        role="img"
      >
        <span
          className="bg-brand-navy block h-full"
          style={{ width: `${share}%` }}
        />
      </div>
      <p
        aria-hidden="true"
        className="text-text-secondary mt-2 flex flex-wrap justify-between gap-2 text-xs"
      >
        <span className="flex items-center gap-1.5">
          <span className="bg-brand-navy size-2 rounded-full" />
          Dentro do limite: {formatCents(within)}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="bg-danger size-2 rounded-full" />
          Acima do limite: {formatCents(totalCents - within)}
        </span>
      </p>
    </div>
  );
}

export function OrderAnalysis({
  order,
  busy,
  onDecide,
  onRetry,
}: {
  order: FinanceQueueEntry;
  busy: boolean;
  onDecide: (kind: "approve" | "reject") => void;
  onRetry: () => void;
}) {
  const titleId = useId();
  const { availableCreditCents, excessCents } = order;

  return (
    <article
      aria-labelledby={titleId}
      className="border-border-default bg-surface-card @container overflow-hidden rounded-lg border"
    >
      <SectionHeader icon="fileText" title="Análise do pedido" />
      {/* A new selection fades its content in. */}
      <div
        className="transition-opacity duration-200 motion-reduce:transition-none starting:opacity-0"
        key={order.id}
      >
        <div className="space-y-6 p-5 sm:p-6">
          <header>
            <h3
              className="text-brand-navy text-2xl font-semibold tracking-tight break-words"
              id={titleId}
            >
              {order.customer.name}
            </h3>
            <p className="text-text-secondary mt-1 text-sm">
              <span className="font-mono tabular-nums">
                {order.customer.erpId}
              </span>
              {" · "}
              {order.seller ? `Vendedor: ${order.seller.name}` : "Sem vendedor"}
            </p>
            {order.forwardedAt ? (
              <p className="text-text-secondary mt-0.5 text-xs">
                Encaminhado por {order.forwardedBy?.name ?? "usuário removido"}{" "}
                em {formatForwardedAt(order.forwardedAt)}
              </p>
            ) : null}
          </header>

          <div>
            <dl className="divide-border-default grid divide-y @md:grid-cols-3 @md:divide-x @md:divide-y-0">
              {(
                [
                  ["Total do pedido", formatCents(order.totalCents), false],
                  ["Limite disponível", amount(availableCreditCents), false],
                  ["Excedente", amount(excessCents), true],
                ] as const
              ).map(([term, value, excess]) => (
                <div
                  className="py-3 @md:px-5 @md:py-1 @md:first:pl-0 @md:last:pr-0"
                  key={term}
                >
                  <dt className="text-text-secondary text-xs">{term}</dt>
                  <dd
                    className={`mt-1 text-lg font-semibold tabular-nums ${excess ? "text-danger" : "text-text-primary"}`}
                  >
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {availableCreditCents !== null && excessCents !== null ? (
            <LimitBar
              availableCreditCents={availableCreditCents}
              excessCents={excessCents}
              totalCents={order.totalCents}
            />
          ) : null}

          {isApproved(order) ? (
            <p className="text-text-primary rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm">
              Pedido aprovado, mas ainda não chegou ao ERP.
            </p>
          ) : null}

          <section>
            <h4 className="text-text-primary text-sm font-semibold">
              Justificativa do vendedor
            </h4>
            <p className="border-border-default border-l-brand-amber bg-surface-table-head text-text-primary mt-2 rounded-md border border-l-4 px-4 py-3 text-sm leading-relaxed break-words whitespace-pre-line">
              {order.justification ?? "Sem justificativa"}
            </p>
          </section>
        </div>
      </div>
      {!isApproved(order) ? (
        <div className="border-border-default bg-surface-table-head flex flex-wrap justify-end gap-3 border-t px-5 py-3 sm:px-6">
          <button
            className={`${dangerButton} flex-1 sm:flex-none`}
            disabled={busy}
            onClick={() => onDecide("reject")}
            type="button"
          >
            Recusar
          </button>
          <button
            className={`${primaryButton} min-w-40 flex-1 sm:flex-none`}
            disabled={busy}
            onClick={() => onDecide("approve")}
            type="button"
          >
            Aprovar
          </button>
        </div>
      ) : canRetrySend(order) ? (
        <div className="border-border-default bg-surface-table-head flex flex-wrap justify-end gap-3 border-t px-5 py-3 sm:px-6">
          <button
            className={`${primaryButton} min-w-40 flex-1 sm:flex-none`}
            disabled={busy}
            onClick={onRetry}
            type="button"
          >
            Tentar de novo
          </button>
        </div>
      ) : null}
    </article>
  );
}
