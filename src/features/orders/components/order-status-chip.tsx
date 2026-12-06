import { orderStatusLabels } from "../lib/order-status-labels";
import type { OrderStatus } from "../types/order";
import { failure } from "./styles";

const neutral = "text-zinc-800 dark:text-zinc-200";
const success = "text-green-900 dark:text-green-200";
const attention = "text-amber-900 dark:text-amber-200";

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
