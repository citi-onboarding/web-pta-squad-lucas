import type { ApiClient } from "@/shared/lib/api/create-client";

import {
  approvalResultSchema,
  financeQueueSchema,
  rejectionResultSchema,
} from "../types/finance-queue";

const ORDERS_PATH = "api/v1/orders";
// The approval waits for the ERP, beyond the default request timeout.
const APPROVE_TIMEOUT_MS = 30_000;

function orderPath(orderId: string) {
  return `${ORDERS_PATH}/${encodeURIComponent(orderId)}`;
}

export function getFinanceQueue(client: ApiClient, signal?: AbortSignal) {
  return client.request(`${ORDERS_PATH}/finance-queue`, {
    schema: financeQueueSchema,
    signal,
  });
}

export function approveOrder(client: ApiClient, orderId: string) {
  return client.request(`${orderPath(orderId)}/approve`, {
    method: "POST",
    body: {},
    schema: approvalResultSchema,
    timeoutMs: APPROVE_TIMEOUT_MS,
  });
}

export function rejectOrder(
  client: ApiClient,
  orderId: string,
  reason: string,
) {
  return client.request(`${orderPath(orderId)}/reject`, {
    method: "POST",
    body: { reason },
    schema: rejectionResultSchema,
  });
}
