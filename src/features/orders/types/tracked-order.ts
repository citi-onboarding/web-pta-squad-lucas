import { z } from "zod";

import { draftItemSchema, timestampSchema } from "./order";
import { statusSchema } from "./submission";

// The responses of GET /api/v1/orders/mine and /api/v1/orders/mine/{id}.
const summarySchema = z.object({
  id: z.uuid(),
  status: statusSchema,
  createdAt: timestampSchema,
  customer: z.object({ id: z.uuid(), erpId: z.string(), name: z.string() }),
  totalCents: z.number().int(),
  erpOrderNumber: z.number().int().nullable(),
});

export const trackedOrderListSchema = z.object({
  orders: z.array(summarySchema),
  // Opaque: it is only ever sent back.
  nextCursor: z.string().min(1).nullable(),
});

const historyEntrySchema = z.object({
  occurredAt: timestampSchema,
  previousStatus: statusSchema.nullable(),
  nextStatus: statusSchema,
  reason: z.string().nullable(),
  actor: z.object({ id: z.uuid(), name: z.string() }),
});

export const trackedOrderSchema = summarySchema.extend({
  updatedAt: timestampSchema,
  reviewedTotalCents: z.number().int(),
  erpTotalCents: z.number().int().nullable(),
  items: z.array(draftItemSchema),
  history: z.array(historyEntrySchema),
});

export type OrderStatus = z.output<typeof statusSchema>;
export type TrackedOrderList = z.output<typeof trackedOrderListSchema>;
export type TrackedOrderFilters = {
  customerId?: string;
  status?: OrderStatus;
};
