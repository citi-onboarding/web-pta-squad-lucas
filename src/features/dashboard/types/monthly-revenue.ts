import { z } from "zod";

import { weeklyRevenueSchema } from "./weekly-revenue";

const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);
const cents = z.int().nonnegative();

export const monthlyRevenueSchema = z.object({
  months: z.array(z.object({ month, totalCents: cents })).min(1),
});

export const monthlyRevenueDetailSchema = z.object({
  month,
  totalCents: cents,
  previousYearTotalCents: cents.nullable(),
  changePct: z.number().nullable(),
  bySeller: weeklyRevenueSchema.shape.bySeller,
  categoryBreakdown: z.object({
    source: z.enum(["HISTORICAL_ORDER_ITEMS", "PORTAL_ORDER_ITEMS"]),
    coverage: z.enum(["AVAILABLE", "PARTIAL", "UNAVAILABLE"]),
    items: z.array(
      z.object({ category: z.string().nullable(), amountCents: z.int() }),
    ),
  }),
});

export type MonthlyRevenuePoint = z.infer<
  typeof monthlyRevenueSchema
>["months"][number];
export type MonthlyRevenueDetail = z.infer<typeof monthlyRevenueDetailSchema>;
