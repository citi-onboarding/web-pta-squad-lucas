// The proportions of the projected credit bar, from amounts the screen
// already has. The server decides the credit; this only draws the shares.
export type CreditMeterInput = {
  // Null when the customer's limit could not be read.
  limitCents: number | null;
  openCents: number;
  overdueCents: number;
  // The credit available now, before this order.
  availableCents: number;
  // The order being built.
  totalCents: number;
};

export type CreditMeter = {
  // "limit": shares of the limit. "available": the limit is unknown, so the
  // shares are of the credit available now. "none": nothing to measure against.
  base: "limit" | "available" | "none";
  openPercent: number;
  overduePercent: number;
  orderPercent: number;
  // What is left of the track, never negative.
  remainingPercent: number;
  // Share committed with this order, which can pass 100; null with no base.
  committedPercent: number | null;
  projectedCents: number;
  // The projected balance is below zero.
  over: boolean;
};

export function creditMeter({
  limitCents,
  openCents,
  overdueCents,
  availableCents,
  totalCents,
}: CreditMeterInput): CreditMeter {
  const projectedCents = availableCents - totalCents;
  const hasLimit = limitCents !== null && limitCents > 0;
  const base: CreditMeter["base"] = hasLimit
    ? "limit"
    : limitCents === null && availableCents > 0
      ? "available"
      : "none";
  const size = hasLimit ? limitCents : availableCents;
  const open = hasLimit ? Math.max(0, openCents) : 0;
  const overdue = hasLimit ? Math.max(0, overdueCents) : 0;
  const order = Math.max(0, totalCents);

  // Without a base, the parts are drawn against each other so that an order
  // against a zero limit still fills the bar.
  const reference = base === "none" ? open + overdue + order : size;
  const shares =
    reference > 0
      ? [open / reference, overdue / reference, order / reference]
      : [0, 0, 0];
  const sum = shares[0]! + shares[1]! + shares[2]!;
  // The bar never leaves its container.
  const scale = sum > 1 ? 1 / sum : 1;
  const [openPercent, overduePercent, orderPercent] = shares.map(
    (share) => share * scale * 100,
  ) as [number, number, number];

  return {
    base,
    openPercent,
    overduePercent,
    orderPercent,
    remainingPercent: Math.max(
      0,
      100 - openPercent - overduePercent - orderPercent,
    ),
    committedPercent: base === "none" ? null : Math.round(sum * 100),
    projectedCents,
    over: projectedCents < 0,
  };
}
