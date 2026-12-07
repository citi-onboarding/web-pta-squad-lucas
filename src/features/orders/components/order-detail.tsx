import { shortId } from "../lib/format";
import { customerCode, orderTitle } from "../lib/tracked-order-texts";
import type { TrackedOrder } from "../types/tracked-order";
import { OrderHistory } from "./order-history";
import { OrderItemsTable } from "./order-items-table";
import { OrderStatusChip } from "./order-status-chip";
import { OrderSummary } from "./order-summary";

function OrderHeader({ order }: { order: TrackedOrder }) {
  return (
    <header className="bg-foreground text-background mt-4 rounded-md px-4 py-5">
      <h1 className="text-2xl font-semibold">
        {orderTitle(shortId(order.id))}
      </h1>
      <p className="mt-1 font-medium break-words">{order.customer.name}</p>
      <p className="text-sm">{customerCode(order.customer.erpId)}</p>
      {/* The chip's tones are made for the page background. */}
      <p className="mt-2">
        <span className="bg-surface-card inline-block rounded-full">
          <OrderStatusChip status={order.status} />
        </span>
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
      <OrderItemsTable items={order.items} />
      <OrderHistory history={order.history} />
    </>
  );
}
