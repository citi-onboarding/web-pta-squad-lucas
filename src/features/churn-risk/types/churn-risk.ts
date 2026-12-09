import { z } from "zod";

const person = z.object({ id: z.string(), name: z.string() });
export const churnContactSchema = z.object({
  contactedAt: z.iso.datetime({ offset: true }),
  recordedBy: person,
});

const churnRiskItem = z.object({
  customerId: z.uuid(),
  customerCode: z.string(),
  customerName: z.string(),
  seller: person.nullable(),
  segment: z.string(),
  band: z.enum(["HIGH", "MEDIUM"]),
  probability: z.number().min(0).max(1),
  mainReason: z.string(),
  calculatedAt: z.iso.datetime({ offset: true }),
  lastPurchaseDate: z.iso.date().nullable(),
  revenue12mCents: z.int(),
  contact: churnContactSchema.nullable(),
});

export const churnRiskListSchema = z.object({
  items: z.array(churnRiskItem),
  sellers: z.array(person),
  segments: z.array(z.string()),
  calculatedAt: z.iso.datetime({ offset: true }).nullable(),
});

export type ChurnRiskList = z.infer<typeof churnRiskListSchema>;
export type ChurnRiskItem = z.infer<typeof churnRiskItem>;
