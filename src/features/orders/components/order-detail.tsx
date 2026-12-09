import { shortId } from "../lib/format";
import type { TrackedOrder } from "../types/tracked-order";
import { OrderHistory } from "./order-history";
import { OrderItemsTable } from "./order-items-table";
import { OrderStatusChip } from "./order-status-chip";
import { OrderSummary } from "./order-summary";
import { title } from "./styles";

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

// A loaded order. It is read only: nothing here edits or sends.
export function OrderDetail({ order }: { order: TrackedOrder }) {
  return (
    <>
      <OrderHeader order={order} />
      <OrderSummary order={order} />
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
