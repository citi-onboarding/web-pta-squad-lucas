import { z } from "zod";

import { parseAbsolute } from "@/shared/lib/datetime";

export const MAX_DRAFT_LINES = 50;
export const MAX_QUANTITY = 2_147_483_647;

const timestampSchema = z.string().transform((value, context) => {
  try {
    return parseAbsolute(value);
  } catch {
    context.addIssue({ code: "custom", message: "Invalid timestamp." });

    return z.NEVER;
  }
});

const centsSchema = z.number().int();

const draftSummarySchema = z.object({
  id: z.uuid(),
  customerId: z.uuid(),
  status: z.literal("DRAFT"),
  totalCents: centsSchema,
  updatedAt: timestampSchema,
});

export const draftListSchema = z.object({
  orders: z.array(draftSummarySchema),
});

const draftItemSchema = z.object({
  id: z.uuid(),
  productId: z.uuid(),
  product: z.object({
    erpId: z.string(),
    description: z.string(),
    unit: z.string(),
    active: z.boolean(),
  }),
  quantity: z.number().int().positive(),
  unitPriceCents: centsSchema,
  subtotalCents: centsSchema,
});

const creditDecisionSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("allowed") }),
  z.object({
    kind: z.literal("customer-not-active"),
    customerStatus: z.enum(["BLOCKED", "INACTIVE", "PROSPECT"]),
  }),
  z.object({
    kind: z.literal("insufficient-credit"),
    excessCents: centsSchema.positive(),
  }),
]);

// The answer of an on-request credit check, with the amounts of a block.
export const creditCheckSchema = z.discriminatedUnion("kind", [
  creditDecisionSchema.options[0],
  creditDecisionSchema.options[1],
  creditDecisionSchema.options[2].extend({
    totalCents: centsSchema,
    availableCreditCents: centsSchema,
  }),
  z.object({ kind: z.literal("unavailable") }),
]);

export const draftSchema = draftSummarySchema.extend({
  sellerId: z.uuid().nullable(),
  createdAt: timestampSchema,
  customer: z.object({ id: z.uuid(), erpId: z.string(), name: z.string() }),
  availableCreditCents: centsSchema,
  creditDecision: creditDecisionSchema,
  items: z.array(draftItemSchema),
});

export const createdDraftSchema = z.object({ id: z.uuid() });

const catalogProductSchema = z.object({
  id: z.uuid(),
  erpId: z.string(),
  description: z.string(),
  unit: z.string(),
  listPriceCents: centsSchema,
});

export const productListSchema = z.object({
  products: z.array(catalogProductSchema),
});

export type Draft = z.output<typeof draftSchema>;
export type CreditDecision = Draft["creditDecision"];
export type CreditCheck = z.output<typeof creditCheckSchema>;
export type DraftSummary = z.output<typeof draftSummarySchema>;
export type CatalogProduct = z.output<typeof catalogProductSchema>;

// The authenticated session that draft data was read or saved for.
export type DraftActor = {
  id: string;
  role: string;
  // Whether the confirmed session is still this actor's.
  isCurrent: () => boolean;
};

// A line of the item set as the actor currently wants it.
export type DraftLine = {
  productId: string;
  quantity: number;
  erpId: string;
  description: string;
  unit: string;
  unitPriceCents: number;
  // False when the product was deactivated after it entered the draft.
  active: boolean;
};
