import { z } from "zod";

const customerStatusSchema = z.enum([
  "ACTIVE",
  "BLOCKED",
  "INACTIVE",
  "PROSPECT",
]);

const customerSummarySchema = z.object({
  id: z.uuid(),
  erpId: z.string(),
  name: z.string(),
  cnpj: z.string(),
  city: z.string(),
  state: z.string(),
  segment: z.string(),
  status: customerStatusSchema,
  seller: z.object({ id: z.uuid(), name: z.string() }).nullable(),
});

export const customerSearchSchema = z.object({
  customers: z.array(customerSummarySchema),
});

export const customerCardSchema = customerSummarySchema.extend({
  erpSellerName: z.string().nullable(),
  credit: z.object({
    limitCents: z.int(),
    openCents: z.int(),
    overdueCents: z.int(),
    availableCents: z.int(),
  }),
  overdueReceivables: z.array(
    z.object({
      erpId: z.int(),
      installment: z.string(),
      amountCents: z.int(),
      dueDate: z.iso.date(),
      daysOverdue: z.int().positive(),
    }),
  ),
  // Unavailable always comes with its reason.
  newOrder: z.discriminatedUnion("allowed", [
    z.object({ allowed: z.literal(true), reason: z.null() }),
    z.object({
      allowed: z.literal(false),
      reason: z.enum(["customer-not-active", "role-cannot-order"]),
    }),
  ]),
  risk: z
    .object({
      band: z.enum(["HIGH", "MEDIUM", "LOW"]),
      mainReason: z.string(),
      calculatedAt: z.iso.datetime({ offset: true }),
    })
    .nullable(),
});

export type CustomerCard = z.infer<typeof customerCardSchema>;
export type CustomerStatus = z.infer<typeof customerStatusSchema>;
export type CustomerSummary = z.infer<typeof customerSummarySchema>;

// Who is asking: the server's answer depends on the portfolio and the role.
export type CustomerReader = {
  id: string;
  role: "SELLER" | "MANAGER" | "FINANCE" | "ADMIN";
};
