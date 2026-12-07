import { z } from "zod";

import { parseAbsolute } from "@/shared/lib/datetime";

export const MAX_DRAFT_LINES = 50;
export const MAX_QUANTITY = 2_147_483_647;

export const timestampSchema = z.string().transform((value, context) => {
  try {
    return parseAbsolute(value);
  } catch {
    context.addIssue({ code: "custom", message: "Invalid timestamp." });

    return z.NEVER;
  }
});

export const centsSchema = z.number().int();

export const orderStatusSchema = z.enum([
  "DRAFT",
  "SENDING",
  "SEND_ERROR",
  "SENT_TO_ERP",
  "CREDIT_BLOCKED",
  "AWAITING_FINANCE",
  "APPROVED",
  "REJECTED",
]);

// The customer as an order names it: erpId is the customer code.
export const orderCustomerSchema = z.object({
  id: z.uuid(),
  erpId: z.string(),
  name: z.string(),
});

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

export const draftItemSchema = z.object({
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

// A block found against the current ERP data, with the amounts it compared.
export const creditBlockSchema = z.discriminatedUnion("kind", [
  creditDecisionSchema.options[1],
  creditDecisionSchema.options[2].extend({
    totalCents: centsSchema,
    availableCreditCents: centsSchema,
  }),
]);

export const draftSchema = draftSummarySchema.extend({
  // Identifies the reviewed content; opaque to the browser.
  draftRevision: z.string().min(1),
  sellerId: z.uuid().nullable(),
  createdAt: timestampSchema,
  customer: orderCustomerSchema,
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

export type OrderStatus = z.output<typeof orderStatusSchema>;
export type Draft = z.output<typeof draftSchema>;
export type CreditDecision = Draft["creditDecision"];
export type CreditBlock = z.output<typeof creditBlockSchema>;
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

// The part of the customer's credit that the draft does not carry: the limit
// and what is committed. Supplied by the application, which owns the customer.
export type CreditBreakdown = {
  limitCents: number;
  openCents: number;
  overdueCents: number;
};
