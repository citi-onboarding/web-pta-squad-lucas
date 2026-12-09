import { orderStatusLabels } from "../lib/order-status-labels";
import type { OrderStatus } from "../types/order";

const neutral = "bg-text-muted";
const success = "bg-success";
const attention = "bg-brand-amber";
const failure = "bg-danger";

const dots: Record<OrderStatus, string> = {
  DRAFT: neutral,
  SENDING: neutral,
  SENT_TO_ERP: success,
  SEND_ERROR: failure,
  CREDIT_BLOCKED: attention,
  AWAITING_FINANCE: attention,
  APPROVED: success,
  REJECTED: failure,
};

// The status is its text; the dot only repeats it, as in Contratos e avisos.
export function OrderStatusChip({ status }: { status: OrderStatus }) {
  return (
    <span className="text-text-primary inline-flex items-baseline gap-2 whitespace-nowrap">
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 shrink-0 -translate-y-px rounded-full ${dots[status]}`}
      />
      {orderStatusLabels[status]}
    </span>
  );
}
