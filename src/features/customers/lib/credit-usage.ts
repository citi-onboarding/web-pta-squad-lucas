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

// Red stub: the rules arrive in the Green phase.
export function creditUsage(credit: CreditAmounts): CreditUsage {
  void credit;
  throw new Error("Not implemented.");
}
