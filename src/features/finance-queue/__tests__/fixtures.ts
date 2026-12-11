// Invented data following GET /api/v1/orders/finance-queue (S3-07).
export const ana = {
  id: "30000000-0000-4000-8000-000000000001",
  name: "Ana Souza",
};

export const waitingOrders = [
  {
    id: "40000000-0000-4000-8000-000000000001",
    customer: {
      id: "20000000-0000-4000-8000-000000000001",
      erpId: "C0102",
      name: "Mercado Sol",
    },
    seller: ana,
    totalCents: 2000000,
    availableCreditCents: 1500000,
    excessCents: 500000,
    justification: "Cliente paga na sexta",
    forwardedAt: "2026-12-09T13:00:00.000Z",
    forwardedBy: ana,
  },
  {
    id: "40000000-0000-4000-8000-000000000002",
    customer: {
      id: "20000000-0000-4000-8000-000000000002",
      erpId: "C0205",
      name: "Atacado Recife",
    },
    seller: null,
    totalCents: 300000,
    availableCreditCents: 100000,
    excessCents: 200000,
    justification: "Obra grande do cliente",
    forwardedAt: "2026-12-09T14:30:00.000Z",
    forwardedBy: {
      id: "30000000-0000-4000-8000-000000000002",
      name: "Bruno Lima",
    },
  },
];

export type QueueStatus =
  "AWAITING_FINANCE" | "APPROVED" | "SENDING" | "SEND_ERROR";
export type QueueNextAction = "none" | "wait" | "retry-send" | "reconcile";

// An order finance approved whose send did not reach the ERP (S3-07 D7).
export function approvedOrder(
  status: QueueStatus,
  nextAction: QueueNextAction,
  base: (typeof waitingOrders)[number] = waitingOrders[0]!,
) {
  return { ...base, status, nextAction };
}

export function approvalResult(
  status: string,
  erpOrderNumber: number | null,
  nextAction?: QueueNextAction,
) {
  return {
    orderId: waitingOrders[0]!.id,
    status,
    draftRevision: null,
    erpOrderNumber,
    reviewedTotalCents: 2000000,
    erpTotalCents: erpOrderNumber ? 2000000 : null,
    erpPriceDiffers: false,
    nextAction: nextAction ?? (status === "SEND_ERROR" ? "retry-send" : "none"),
    priceChange: null,
    outcome:
      status === "SEND_ERROR" ? { code: "order-send-unavailable" } : null,
    history: [],
  };
}
