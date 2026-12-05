export const weeklyRevenue = {
  weekStart: "2026-10-05",
  weekEnd: "2026-10-11",
  previousWeekStart: "2026-09-28",
  previousWeekEnd: "2026-10-04",
  isCurrentWeek: true,
  totalCents: 125050,
  previousWeekCents: 100040,
  changePct: 25,
  bySeller: [
    {
      sellerId: "seller-ana",
      sellerName: "Ana Lima",
      revenueCents: 75030,
      sharePct: 60,
    },
    {
      sellerId: null,
      sellerName: "Sem carteira",
      revenueCents: 50020,
      sharePct: 40,
    },
  ],
  byState: [
    { state: "AL", revenueCents: 75030, sharePct: 60 },
    { state: "PE", revenueCents: 50020, sharePct: 40 },
  ],
};

export const cutoffRevenue = {
  ...weeklyRevenue,
  weekStart: "2026-09-28",
  weekEnd: "2026-10-04",
  previousWeekStart: "2026-09-21",
  previousWeekEnd: "2026-09-27",
  isCurrentWeek: false,
  totalCents: 200000,
  previousWeekCents: 250000,
  changePct: -20,
  bySeller: [
    {
      sellerId: "seller-bia",
      sellerName: "Bia Dias",
      revenueCents: 200000,
      sharePct: 100,
    },
  ],
  byState: [{ state: "SE", revenueCents: 200000, sharePct: 100 }],
};
