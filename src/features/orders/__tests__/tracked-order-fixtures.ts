// Invented data following the backend contract of GET /api/v1/orders/mine and
// GET /api/v1/orders/mine/{id}. No imports, so Playwright can use this file.
export type TrackedStatus =
  | "DRAFT"
  | "SENDING"
  | "SEND_ERROR"
  | "SENT_TO_ERP"
  | "CREDIT_BLOCKED"
  | "AWAITING_FINANCE"
  | "APPROVED"
  | "REJECTED";

export type TrackedCustomer = { id: string; erpId: string; name: string };
export type TrackedSeller = { id: string; name: string };

export type TrackedSummary = {
  id: string;
  status: TrackedStatus;
  createdAt: string;
  customer: TrackedCustomer;
  seller: TrackedSeller | null;
  totalCents: number;
  erpOrderNumber: number | null;
};

export type HistoryEntry = {
  occurredAt: string;
  previousStatus: TrackedStatus | null;
  nextStatus: TrackedStatus;
  reason: string | null;
  actor: { id: string; name: string };
};

export type TrackedDetail = TrackedSummary & {
  updatedAt: string;
  reviewedTotalCents: number;
  erpTotalCents: number | null;
  items: {
    id: string;
    productId: string;
    product: {
      erpId: string;
      description: string;
      unit: string;
      active: boolean;
    };
    quantity: number;
    unitPriceCents: number;
    subtotalCents: number;
  }[];
  history: HistoryEntry[];
  // Absent before the finance approval (S3-07) existed.
  justification?: string | null;
  rejectionReason?: string | null;
};

export const mercadoSol: TrackedCustomer = {
  id: "20000000-0000-4000-8000-000000000001",
  erpId: "C0102",
  name: "Mercado Sol",
};

export const atacado: TrackedCustomer = {
  id: "20000000-0000-4000-8000-000000000002",
  erpId: "C0205",
  name: "Atacado Bom Preço",
};

export const aguaViva: TrackedCustomer = {
  id: "20000000-0000-4000-8000-000000000003",
  erpId: "C0310",
  name: "Água Viva",
};

export const ana: TrackedSeller = {
  id: "3f0c8a52-6d1e-4b7a-9c43-2a5e8f1b7d90",
  name: "Ana Souza",
};

export const patricia: TrackedSeller = {
  id: "3f0c8a52-6d1e-4b7a-9c43-2a5e8f1b7d91",
  name: "Patrícia Lins",
};

export const draftOrder: TrackedSummary = {
  id: "70000000-0000-4000-8000-000000000001",
  status: "DRAFT",
  createdAt: "2026-12-05T13:30:00.000Z",
  customer: mercadoSol,
  seller: ana,
  totalCents: 12345,
  erpOrderNumber: null,
};

export const sentOrder: TrackedSummary = {
  id: "70000000-0000-4000-8000-000000000002",
  status: "SENT_TO_ERP",
  createdAt: "2026-12-04T18:00:00.000Z",
  customer: atacado,
  seller: patricia,
  totalCents: 10500,
  erpOrderNumber: 4321,
};

export const sentDetail: TrackedDetail = {
  ...sentOrder,
  updatedAt: "2026-12-04T18:05:00.000Z",
  reviewedTotalCents: 10000,
  erpTotalCents: 10500,
  items: [
    {
      id: "72000000-0000-4000-8000-000000000001",
      productId: "10000000-0000-4000-8000-000000000005",
      product: {
        erpId: "P0042",
        description: "Sample Soap",
        unit: "UN",
        active: true,
      },
      quantity: 12,
      unitPriceCents: 500,
      subtotalCents: 6000,
    },
    {
      id: "72000000-0000-4000-8000-000000000002",
      productId: "10000000-0000-4000-8000-000000000007",
      product: {
        erpId: "P0099",
        description: "Sample Sponge",
        unit: "CX",
        active: false,
      },
      quantity: 10,
      unitPriceCents: 400,
      subtotalCents: 4000,
    },
  ],
  history: [
    {
      occurredAt: "2026-12-04T18:00:00.000Z",
      previousStatus: null,
      nextStatus: "DRAFT",
      reason: null,
      actor: ana,
    },
    {
      occurredAt: "2026-12-04T18:04:00.000Z",
      previousStatus: "DRAFT",
      nextStatus: "SENDING",
      reason: "send-started",
      actor: ana,
    },
    {
      occurredAt: "2026-12-04T18:05:00.000Z",
      previousStatus: "SENDING",
      nextStatus: "SENT_TO_ERP",
      reason: "erp-accepted",
      actor: ana,
    },
  ],
};

export const draftDetail: TrackedDetail = {
  ...draftOrder,
  updatedAt: "2026-12-05T13:30:00.000Z",
  reviewedTotalCents: 12345,
  erpTotalCents: null,
  items: [],
  history: [],
};

// Drafts of one customer, newest first, for pagination.
export function manyOrders(
  count: number,
  customer: TrackedCustomer = mercadoSol,
): TrackedSummary[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `71000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
    status: "DRAFT",
    createdAt: new Date(Date.UTC(2026, 10, 1, 12, count - index)).toISOString(),
    customer,
    seller: ana,
    totalCents: (index + 1) * 100,
    erpOrderNumber: null,
  }));
}
