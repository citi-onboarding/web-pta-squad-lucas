import { Link } from "react-router-dom";

import { formatCents } from "../lib/format";
import { formatDateTime } from "../lib/format-date-time";
import { customerCode, erpNumber, listTexts } from "../lib/tracked-order-texts";
import type { TrackedOrderList } from "../types/tracked-order";
import { OrderStatusChip } from "./order-status-chip";
import { card, muted } from "./styles";

type OrderRowProps = { order: TrackedOrderList["orders"][number] };

// One column on a phone, two from `sm` up.
export function OrderRow({ order }: OrderRowProps) {
  return (
    <li>
      <Link
        className={`${card} grid gap-1 break-words sm:grid-cols-2`}
        to={`/pedidos/${order.id}`}
      >
        <span className="font-semibold">{order.customer.name}</span>
        <span className={muted}>{customerCode(order.customer.erpId)}</span>
        <span>
          <OrderStatusChip status={order.status} />
        </span>
        <span>{formatDateTime(order.createdAt)}</span>
        <span>
          {order.erpOrderNumber === null
            ? listTexts.noErpNumber
            : erpNumber(order.erpOrderNumber)}
        </span>
        <span className="font-semibold">{formatCents(order.totalCents)}</span>
      </Link>
    </li>
  );
}
