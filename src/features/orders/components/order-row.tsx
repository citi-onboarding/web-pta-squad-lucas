import { Link, useNavigate } from "react-router-dom";

import { formatCents, shortId } from "../lib/format";
import { formatDateTime } from "../lib/format-date-time";
import { listTexts } from "../lib/tracked-order-texts";
import type { TrackedOrderList } from "../types/tracked-order";
import { OrderStatusChip } from "./order-status-chip";
import { cell } from "./styles";

type OrderRowProps = {
  order: TrackedOrderList["orders"][number];
  showSeller?: boolean;
};

// The whole row opens the order; the link in it is what the keyboard reaches.
export function OrderRow({ order, showSeller = false }: OrderRowProps) {
  const navigate = useNavigate();
  const to = `/pedidos/${order.id}`;

  return (
    <tr
      className="border-border-default hover:bg-surface-hover text-text-primary group cursor-pointer border-b transition-colors last:border-b-0 motion-reduce:transition-none"
      onClick={(event) => {
        if (!(event.target as HTMLElement).closest("a")) {
          void navigate(to);
        }
      }}
    >
      <td className={cell}>
        <Link
          className="focus-visible:outline-brand-navy rounded font-medium whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2"
          to={to}
        >
          Pedido{" "}
          <span className="font-mono tabular-nums">{shortId(order.id)}</span>
        </Link>
      </td>
      <td className={cell}>
        <span className="block font-medium break-words">
          {order.customer.name}
        </span>
        <span className="text-text-secondary block font-mono text-xs">
          {order.customer.erpId}
        </span>
      </td>
      {showSeller ? (
        <td className={cell}>
          {order.seller === null ? (
            <span className="text-text-muted">
              <span aria-hidden="true">—</span>
              <span className="sr-only">{listTexts.noSeller}</span>
            </span>
          ) : (
            <span className="break-words">{order.seller.name}</span>
          )}
        </td>
      ) : null}
      <td
        className={`${cell} text-text-secondary whitespace-nowrap tabular-nums`}
      >
        {formatDateTime(order.createdAt)}
      </td>
      <td className={cell}>
        <OrderStatusChip status={order.status} />
      </td>
      <td className={`${cell} font-mono tabular-nums`}>
        {order.erpOrderNumber === null ? (
          <span className="text-text-muted font-sans">
            <span aria-hidden="true">—</span>
            <span className="sr-only">{listTexts.noErpNumber}</span>
          </span>
        ) : (
          order.erpOrderNumber
        )}
      </td>
      <td
        className={`${cell} text-right font-semibold whitespace-nowrap tabular-nums`}
      >
        {formatCents(order.totalCents)}
      </td>
    </tr>
  );
}
