import { useId } from "react";

import { LineIcon } from "@/shared/components/line-icon";
import { SectionHeader } from "@/shared/components/section-header";

import { shortId } from "../lib/format";
import { formatDateTime } from "../lib/format-date-time";
import type { TrackedOrder } from "../types/tracked-order";
import { OrderHistory } from "./order-history";
import { OrderItemsTable } from "./order-items-table";
import { OrderStatusChip } from "./order-status-chip";
import { OrderSummary } from "./order-summary";
import { panel, title } from "./styles";

function OrderHeader({ order }: { order: TrackedOrder }) {
  return (
    <header className="min-w-0">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className={title}>
          Pedido{" "}
          <span className="font-mono tracking-normal">{shortId(order.id)}</span>
        </h1>
        <span className="text-sm font-medium">
          <OrderStatusChip status={order.status} />
        </span>
      </div>
      <p className="text-text-secondary mt-1 text-sm break-words">
        {order.customer.name} ·{" "}
        <span className="font-mono tabular-nums">{order.customer.erpId}</span>
      </p>
    </header>
  );
}

// Who took a finance step and when, as the history registered it.
function signature(order: TrackedOrder, reason: string, verb: string) {
  const entry = order.history.findLast((step) => step.reason === reason);

  if (!entry) {
    return null;
  }

  const who = entry.actor.name ?? "usuário removido";
  return `${verb} por ${who} em ${formatDateTime(entry.occurredAt)}`;
}

const quote =
  "border-border-default bg-surface-table-head text-text-primary mt-2 rounded-md border border-l-4 px-4 py-3 text-sm leading-relaxed break-words whitespace-pre-line";

// What the seller asked of finance, and what finance answered.
function FinanceDecision({ order }: { order: TrackedOrder }) {
  const titleId = useId();
  const { justification, rejectionReason } = order;

  if (justification === null && rejectionReason === null) {
    return null;
  }

  const forwarded = signature(order, "finance-forwarded", "Encaminhado");
  const approved = signature(order, "finance-approved", "Aprovado");
  const rejected = signature(order, "finance-rejected", "Recusado");

  return (
    <section aria-labelledby={titleId} className={`${panel} mt-6 mb-6`}>
      <SectionHeader
        icon="wallet"
        title="Análise do financeiro"
        titleId={titleId}
      />
      <div className="space-y-5 p-5">
        {justification === null ? null : (
          <div>
            <h3 className="text-text-primary text-sm font-semibold">
              Justificativa do vendedor
            </h3>
            <p className={`${quote} border-l-brand-amber`}>{justification}</p>
            {forwarded ? (
              <p className="text-text-secondary mt-1.5 text-xs">{forwarded}</p>
            ) : null}
          </div>
        )}
        {rejectionReason === null ? null : (
          <div>
            <h3 className="text-text-primary text-sm font-semibold">
              Motivo da recusa
            </h3>
            <p className={`${quote} border-l-danger`}>{rejectionReason}</p>
            {rejected ? (
              <p className="text-text-secondary mt-1.5 text-xs">{rejected}</p>
            ) : null}
          </div>
        )}
        {approved ? (
          <p className="border-border-default text-text-primary flex items-center gap-2 border-t pt-4 text-sm font-medium">
            <LineIcon name="check" />
            {approved}
          </p>
        ) : null}
      </div>
    </section>
  );
}

// A loaded order. It is read only: nothing here edits or sends.
export function OrderDetail({ order }: { order: TrackedOrder }) {
  return (
    <>
      <OrderHeader order={order} />
      <OrderSummary order={order} />
      <FinanceDecision order={order} />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <OrderItemsTable
          items={order.items}
          reviewedTotalCents={order.reviewedTotalCents}
          totalCents={order.totalCents}
        />
        <OrderHistory history={order.history} />
      </div>
    </>
  );
}
