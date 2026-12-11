import { SectionHeader } from "@/shared/components/section-header";
import { formatCents } from "@/shared/lib/format-cents";

import { formatForwardedAt } from "../lib/finance-texts";
import { isApproved } from "../lib/send-recovery";
import type { FinanceQueueEntry } from "../types/finance-queue";
import { amount } from "./styles";

export function QueueList({
  orders,
  selectedId,
  onSelect,
}: {
  orders: FinanceQueueEntry[];
  selectedId: string;
  onSelect: (orderId: string) => void;
}) {
  return (
    <section className="border-border-default bg-surface-card overflow-hidden rounded-lg border">
      <SectionHeader
        aside={orders.length === 1 ? "1 pedido" : `${orders.length} pedidos`}
        icon="wallet"
        title="Aguardando decisão"
      />
      <ul
        aria-label="Pedidos aguardando"
        className="divide-border-default divide-y"
      >
        {orders.map((order) => {
          const selected = order.id === selectedId;

          return (
            <li key={order.id}>
              <button
                aria-current={selected || undefined}
                className={`hover:bg-surface-table-head focus-visible:outline-brand-navy block w-full border-l-4 px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 motion-reduce:transition-none ${selected ? "border-l-brand-amber bg-surface-table-head" : "border-l-transparent"}`}
                onClick={() => onSelect(order.id)}
                type="button"
              >
                <span className="flex items-baseline justify-between gap-3">
                  <span className="text-text-primary text-sm font-semibold break-words">
                    {order.customer.name}
                  </span>
                  <span className="text-text-secondary shrink-0 font-mono text-xs tabular-nums">
                    {order.customer.erpId}
                  </span>
                </span>
                <span className="text-text-secondary block text-xs">
                  {order.seller ? order.seller.name : "Sem vendedor"}
                </span>
                <span className="mt-2 flex flex-wrap justify-between gap-x-3 gap-y-1 text-xs">
                  <span className="text-text-secondary">
                    Total{" "}
                    <strong className="text-text-primary text-sm tabular-nums">
                      {formatCents(order.totalCents)}
                    </strong>
                  </span>
                  <span className="text-text-secondary">
                    Excedente{" "}
                    <strong className="text-danger text-sm tabular-nums">
                      {amount(order.excessCents)}
                    </strong>
                  </span>
                </span>
                {isApproved(order) ? (
                  <span className="text-danger mt-1 block text-xs font-semibold">
                    {order.nextAction === "wait"
                      ? "Enviando ao ERP"
                      : "Erro de envio"}
                  </span>
                ) : null}
                {order.forwardedAt ? (
                  <span className="text-text-secondary mt-1 block text-xs">
                    {formatForwardedAt(order.forwardedAt)}
                  </span>
                ) : null}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
