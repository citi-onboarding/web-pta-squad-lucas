import { z } from "zod";

const customerSchema = z.object({
  id: z.string(),
  erpId: z.string(),
  name: z.string(),
  cnpj: z.string(),
});

// The published schema allows a null match; a confirmed outcome must have one.
const customerDecisionSchema = z
  .object({
    outcome: z.enum(["confirmed", "needs_choice", "not_found"]),
    match: customerSchema.nullable(),
    options: z.array(customerSchema).max(10),
  })
  .refine(({ outcome, match }) => outcome !== "confirmed" || match !== null, {
    path: ["match"],
  });

const cents = z.number().int().nonnegative();

const candidateSchema = z.object({
  productId: z.string(),
  erpId: z.string(),
  description: z.string(),
  unit: z.string(),
  listPriceCents: cents,
  active: z.boolean(),
  unitMatches: z.boolean(),
});

const proposalLineSchema = z.object({
  asWritten: z.object({
    code: z.string().nullable(),
    description: z.string().nullable(),
    quantity: z.string().nullable(),
    unit: z.string().nullable(),
    unitPrice: z.string().nullable(),
    excerpt: z.string().nullable(),
  }),
  status: z.enum([
    "linked",
    "needs_choice",
    "not_found",
    "inactive_product",
    "unit_mismatch",
    "invalid_quantity",
  ]),
  quantity: z.number().int().nonnegative().nullable(),
  printedUnitPriceCents: cents.nullable(),
  priceDiffers: z.boolean(),
  candidates: z.array(candidateSchema),
});

const proposalItemSchema = z.object({
  productId: z.string(),
  erpId: z.string(),
  description: z.string(),
  unit: z.string(),
  quantity: z.number().int().nonnegative(),
  listPriceCents: cents,
  subtotalCents: cents,
  lineIndexes: z.array(z.number().int().nonnegative()),
  needsSumConfirmation: z.boolean(),
});

const customerCheckSchema = z.object({
  customerId: z.string(),
  status: z.string(),
  availableCreditCents: z.number().int(),
  overdueCount: z.number().int().nonnegative(),
  overdueTotalCents: cents,
});

const proposalAlertSchema = z.object({
  code: z.enum([
    "customer_not_active",
    "over_credit_limit",
    "overdue_receivables",
    "inactive_product",
    "price_differs",
  ]),
  customerId: z.string().nullable(),
  lineIndex: z.number().int().nonnegative().nullable(),
});

// Mirrors `orderProposal` of POST /api/v1/triage (backend design D6).
const orderProposalSchema = z.object({
  lines: z.array(proposalLineSchema),
  items: z.array(proposalItemSchema),
  proposedTotalCents: cents,
  customerChecks: z.array(customerCheckSchema),
  alerts: z.array(proposalAlertSchema),
});

// Mirrors the `200` answer of POST /api/v1/triage in pta-api.
const triageResultObjectSchema = z.object({
  classification: z.enum(["order", "contract", "other"]),
  reason: z.string().min(1),
  customer: customerDecisionSchema,
  notes: z.array(z.string()),
  steps: z.array(
    z.object({
      kind: z.enum(["read", "query", "conclusion"]),
      description: z.string().min(1),
    }),
  ),
  orderProposal: orderProposalSchema
    .nullish()
    .transform((value) => value ?? null),
});

// Every customer the user may pick must have a check in the proposal.
function customerIds({ customer }: z.output<typeof triageResultObjectSchema>) {
  return customer.match
    ? [customer.match.id]
    : customer.options.map(({ id }) => id);
}

export const triageResultSchema = triageResultObjectSchema.refine(
  (result) => {
    if (result.orderProposal === null) return true;
    const checked = new Set(
      result.orderProposal.customerChecks.map(({ customerId }) => customerId),
    );

    return customerIds(result).every((id) => checked.has(id));
  },
  { path: ["orderProposal", "customerChecks"] },
);

export type OrderProposal = NonNullable<TriageResult["orderProposal"]>;

export type TriageResult = z.output<typeof triageResultSchema>;

// The pending lines carried to the order builder by the navigation (design D4).
const pendingLineSchema = z.object({
  lineNumber: z.number().int().min(1),
  excerpt: z.string().nullable(),
  quantity: z.string().nullable(),
  unit: z.string().nullable(),
  status: z.enum([
    "needs_choice",
    "not_found",
    "inactive_product",
    "unit_mismatch",
    "invalid_quantity",
  ]),
});

export const pendingLinesStateSchema = z.object({
  pendingLines: z.array(pendingLineSchema),
});

export type PendingLine = z.output<typeof pendingLineSchema>;

// What the review hands over to open the draft in the order builder.
export type OpenRequest = {
  customerId: string;
  items: { productId: string; quantity: number }[];
  pendingLines: PendingLine[];
};
