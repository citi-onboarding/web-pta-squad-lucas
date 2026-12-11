import { z } from "zod";

import {
  centsSchema,
  creditBlockSchema,
  orderStatusSchema,
  timestampSchema,
} from "./order";

const opaqueSchema = z.string().min(1);

const problemCodeSchema = z.enum([
  "order-draft-changed",
  "order-not-editable",
  "order-price-changed",
  "order-credit-blocked",
  "order-items-invalid",
  "order-erp-refused",
  "order-send-unavailable",
  "order-send-uncertain",
]);

const violationSchema = z.object({
  code: z.enum([
    "empty",
    "too-many-items",
    "quantity-out-of-range",
    "product-unavailable",
  ]),
  productId: z.uuid().nullable(),
});

const reasonSchema = z.object({
  code: z.enum(["customer", "product", "quantity", "items", "other"]),
  productId: z.uuid().nullable(),
});

const reasonsSchema = z
  .array(reasonSchema)
  .min(1)
  .refine(
    (reasons) =>
      new Set(reasons.map((reason) => `${reason.code}:${reason.productId}`))
        .size === reasons.length,
    "Refusal reasons must be unique.",
  );

const priceChangeSchema = z.object({
  confirmationId: opaqueSchema,
  items: z.array(
    z.object({
      productId: z.uuid(),
      oldUnitPriceCents: centsSchema,
      newUnitPriceCents: centsSchema,
    }),
  ),
  totalCents: centsSchema,
});

// A refusal, with the structured fields its code defines.
export const refusalSchema = z.discriminatedUnion("code", [
  z.object({
    code: z.literal("order-credit-blocked"),
    creditDecision: creditBlockSchema,
  }),
  z.object({
    code: z.literal("order-items-invalid"),
    violations: z.array(violationSchema),
  }),
  z.object({
    code: z.literal("order-price-changed"),
    priceChange: priceChangeSchema,
  }),
  z.object({
    code: z.literal("order-erp-refused"),
    reasons: reasonsSchema,
  }),
  z.object({
    code: problemCodeSchema.exclude([
      "order-credit-blocked",
      "order-items-invalid",
      "order-price-changed",
      "order-erp-refused",
    ]),
  }),
]);

const historyEntrySchema = z.object({
  previousStatus: orderStatusSchema.nullable(),
  nextStatus: orderStatusSchema,
  actorId: z.uuid(),
  occurredAt: timestampSchema,
  reason: z.string().nullable(),
  priceDifference: z
    .object({
      reviewedTotalCents: centsSchema,
      erpTotalCents: centsSchema,
      differenceCents: centsSchema,
    })
    .nullable(),
});

const snapshotFields = z.object({
  orderId: z.uuid(),
  erpOrderNumber: z.number().int().nullable(),
  reviewedTotalCents: centsSchema,
  erpTotalCents: centsSchema.nullable(),
  erpPriceDiffers: z.boolean(),
  nextAction: z.enum(["none", "wait", "retry-send", "reconcile"]),
  // Absent in answers of the previous backend: read as not approved.
  financeApproved: z.boolean().default(false),
  priceChange: priceChangeSchema.nullable(),
  outcome: refusalSchema.nullable(),
  // Validated here; rendered by a later change.
  history: z.array(historyEntrySchema),
});

// Only a draft has a revision to review.
export const submissionSchema = z.discriminatedUnion("status", [
  snapshotFields.extend({
    status: z.literal("DRAFT"),
    draftRevision: opaqueSchema,
  }),
  snapshotFields.extend({
    status: orderStatusSchema.exclude(["DRAFT"]),
    draftRevision: z.null(),
  }),
]);

export const forwardResultSchema = z.object({
  orderId: z.uuid(),
  status: z.string(),
  justification: z.string(),
});

export type Submission = z.output<typeof submissionSchema>;
export type PriceChange = z.output<typeof priceChangeSchema>;
export type Refusal = z.output<typeof refusalSchema>;
export type Reason = z.output<typeof reasonSchema>;
export type Violation = z.output<typeof violationSchema>;

// A draft is submitted with its revision; recovery sends an empty body.
export type SubmitBody =
  | { draftRevision: string; priceConfirmationId?: string }
  | Record<string, never>;
