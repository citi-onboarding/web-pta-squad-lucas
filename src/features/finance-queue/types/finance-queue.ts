import { z } from "zod";

const nextActionSchema = z
  .enum(["none", "wait", "retry-send", "reconcile"])
  .default("none");

const namedUserSchema = z.object({ id: z.uuid(), name: z.string() });

// GET /api/v1/orders/finance-queue. Amounts are those of the credit block.
export const financeQueueEntrySchema = z.object({
  id: z.uuid(),
  customer: z.object({ id: z.uuid(), erpId: z.string(), name: z.string() }),
  seller: namedUserSchema.nullable(),
  totalCents: z.number().int(),
  availableCreditCents: z.number().int().nullable(),
  excessCents: z.number().int().nullable(),
  justification: z.string().nullable(),
  forwardedAt: z.iso.datetime({ offset: true }).nullable(),
  forwardedBy: namedUserSchema.nullable(),
  // Absent in answers of the previous backend: read as waiting for a decision.
  status: z
    .enum(["AWAITING_FINANCE", "APPROVED", "SENDING", "SEND_ERROR"])
    .default("AWAITING_FINANCE"),
  nextAction: nextActionSchema,
});

export const financeQueueSchema = z.object({
  orders: z.array(financeQueueEntrySchema),
});

// The submission status that POST /approve answers; only what the page shows.
export const approvalResultSchema = z.object({
  orderId: z.uuid(),
  status: z.string(),
  erpOrderNumber: z.number().int().nullable(),
  nextAction: nextActionSchema,
});

export const rejectionResultSchema = z.object({
  orderId: z.uuid(),
  status: z.string(),
  rejectionReason: z.string(),
});

export type FinanceQueueEntry = z.output<typeof financeQueueEntrySchema>;
export type ApprovalResult = z.output<typeof approvalResultSchema>;
