import { z } from "zod";

import {
  centsSchema,
  draftItemSchema,
  orderCustomerSchema,
  orderStatusSchema,
  timestampSchema,
} from "./order";
import type { OrderStatus } from "./order";

const trackedSellerSchema = z.object({
  id: z.uuid(),
  name: z.string(),
});

// The responses of GET /api/v1/orders/mine and /api/v1/orders/mine/{id}.
const trackedSummarySchema = z.object({
  id: z.uuid(),
  status: orderStatusSchema,
  createdAt: timestampSchema,
  customer: orderCustomerSchema,
  seller: trackedSellerSchema.nullable(),
  totalCents: centsSchema,
  erpOrderNumber: z.number().int().nullable(),
});

export const trackedOrderListSchema = z.object({
  orders: z.array(trackedSummarySchema),
  // Opaque: it is only ever sent back.
  nextCursor: z.string().min(1).nullable(),
});

const historyEntrySchema = z.object({
  occurredAt: timestampSchema,
  previousStatus: orderStatusSchema.nullable(),
  nextStatus: orderStatusSchema,
  reason: z.string().nullable(),
  actor: z.object({ id: z.uuid(), name: z.string() }),
});

export const trackedOrderSchema = trackedSummarySchema.extend({
  updatedAt: timestampSchema,
  reviewedTotalCents: centsSchema,
  erpTotalCents: centsSchema.nullable(),
  items: z.array(draftItemSchema),
  history: z.array(historyEntrySchema),
  // Read as null from a backend that predates the finance approval (S3-07).
  justification: z.string().nullable().default(null),
  rejectionReason: z.string().nullable().default(null),
});

export type TrackedOrderList = z.output<typeof trackedOrderListSchema>;
export type TrackedOrder = z.output<typeof trackedOrderSchema>;
export type TrackedOrderFilters = {
  customerId?: string;
  sellerId?: string;
  status?: OrderStatus;
};
