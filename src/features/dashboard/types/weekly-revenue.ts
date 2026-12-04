import { z } from "zod";

const breakdown = {
  revenueCents: z.int().nonnegative(),
  sharePct: z.number().nonnegative(),
};

export const weeklyRevenueSchema = z.object({
  weekStart: z.iso.date(),
  weekEnd: z.iso.date(),
  previousWeekStart: z.iso.date(),
  previousWeekEnd: z.iso.date(),
  isCurrentWeek: z.boolean(),
  totalCents: z.int().nonnegative(),
  previousWeekCents: z.int().nonnegative(),
  changePct: z.number().nullable(),
  bySeller: z.array(
    z.object({
      sellerId: z.string().nullable(),
      sellerName: z.string(),
      ...breakdown,
    }),
  ),
  byState: z.array(z.object({ state: z.string(), ...breakdown })),
});

export type WeeklyRevenue = z.infer<typeof weeklyRevenueSchema>;
