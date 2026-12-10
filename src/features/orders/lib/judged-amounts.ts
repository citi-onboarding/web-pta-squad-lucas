import type { CreditBlock, Draft } from "../types/order";

// What finance weighs when deciding a forwarded order.
export type JudgedAmounts = {
  totalCents: number;
  excessCents: number;
};

// The refusal carries the amounts the ERP compared; without one, the saved
// draft carries the synchronized decision. Null when no amount block applies.
export function judgedAmounts(
  draft: Draft,
  block: CreditBlock | null,
): JudgedAmounts | null {
  if (block) {
    return block.kind === "insufficient-credit"
      ? {
          totalCents: block.totalCents,
          excessCents: block.excessCents,
        }
      : null;
  }

  return draft.creditDecision.kind === "insufficient-credit"
    ? {
        totalCents: draft.totalCents,
        excessCents: draft.creditDecision.excessCents,
      }
    : null;
}
