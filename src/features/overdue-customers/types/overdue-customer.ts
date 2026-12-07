import { z } from "zod";

export const overdueSellerSchema = z.object({
  id: z.string(),
  name: z.string(),
});

export const overdueReceivableSchema = z.object({
  erpId: z.number().int().positive(),
  installment: z.string(),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  daysLate: z.number().int().positive(),
  amountCents: z.number().int().nonnegative(),
});

export const overdueCustomerSchema = z.object({
  customer: z.object({
    id: z.string(),
    code: z.string(),
    name: z.string(),
  }),
  seller: overdueSellerSchema.nullable(),
  overdueCents: z.number().int().nonnegative(),
  maxDaysLate: z.number().int().positive(),
  receivables: z.array(overdueReceivableSchema),
});

export const overdueCustomersResponseSchema = z.object({
  sellers: z.array(overdueSellerSchema),
  items: z.array(overdueCustomerSchema),
});

export type OverdueSeller = z.infer<typeof overdueSellerSchema>;
export type OverdueReceivable = z.infer<typeof overdueReceivableSchema>;
export type OverdueCustomer = z.infer<typeof overdueCustomerSchema>;
export type OverdueCustomersResponse = z.infer<
  typeof overdueCustomersResponseSchema
>;
