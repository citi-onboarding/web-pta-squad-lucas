import type { FinanceQueueEntry } from "../types/finance-queue";

// An entry finance already approved: it no longer waits for a decision.
export function isApproved(order: Pick<FinanceQueueEntry, "status">) {
  return order.status !== "AWAITING_FINANCE";
}

// The send stopped and finance may send the approval again.
export function canRetrySend(order: Pick<FinanceQueueEntry, "nextAction">) {
  return order.nextAction === "retry-send" || order.nextAction === "reconcile";
}
