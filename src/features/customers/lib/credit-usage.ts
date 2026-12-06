import type { CustomerCard } from "../types/customer";

type CreditAmounts = Pick<
  CustomerCard["credit"],
  "limitCents" | "openCents" | "overdueCents"
>;

export type CreditUsage = {
  // Exact shares of the bar, for the widths of its two parts.
  openPercent: number;
  overduePercent: number;
  // Whole percent of the limit, for the description.
  committedPercent: number;
};

// The share of the credit limit taken by open and overdue amounts.
export function creditUsage(credit: CreditAmounts): CreditUsage {
  if (credit.limitCents <= 0) {
    return { openPercent: 0, overduePercent: 0, committedPercent: 0 };
  }

  const open = Math.max(0, credit.openCents);
  const overdue = Math.max(0, credit.overdueCents);
  const total = open + overdue;
  // Above the limit, the two parts fill the bar in proportion.
  const base = Math.max(total, credit.limitCents);

  return {
    openPercent: (open * 100) / base,
    overduePercent: (overdue * 100) / base,
    // Rounded down, so 100 means the limit is reached.
    committedPercent:
      total >= credit.limitCents
        ? 100
        : Math.floor((total * 100) / credit.limitCents),
  };
}
