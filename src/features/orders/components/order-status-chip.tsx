import { orderStatusLabels } from "../lib/order-status-labels";
import type { OrderStatus } from "../types/order";

const neutral = "text-text-primary";
const success = "text-success";
const attention = "text-warning";
const failure = "text-danger";

const tones: Record<OrderStatus, string> = {
  DRAFT: neutral,
  SENDING: neutral,
  SENT_TO_ERP: success,
  SEND_ERROR: failure,
  CREDIT_BLOCKED: attention,
  AWAITING_FINANCE: attention,
  APPROVED: success,
  REJECTED: failure,
};

// The status is its text; the border and color only reinforce it.
export function OrderStatusChip({ status }: { status: OrderStatus }) {
  return (
    <span
      className={`inline-block rounded-full border border-current px-3 py-0.5 text-sm font-medium ${tones[status]}`}
    >
      {orderStatusLabels[status]}
    </span>
  );
}
