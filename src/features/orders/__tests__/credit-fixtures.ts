// Invented data for the credit decision scenarios. Decisions are written out by
// hand so that each case states what the server answered.
import { buildDraft, buildItem, firstDraft, soap } from "./fixtures";
import type { CreditDecision } from "./fixtures";

// A draft of soap units at R$ 5,00 each, with the given server decision.
export function creditDraft(
  quantity: number,
  availableCreditCents: number,
  creditDecision: CreditDecision,
) {
  return {
    ...buildDraft(
      firstDraft.id,
      [buildItem(soap, quantity)],
      availableCreditCents,
    ),
    creditDecision,
  };
}

export const allowed: CreditDecision = { kind: "allowed" };

export function insufficient(excessCents: number): CreditDecision {
  return { kind: "insufficient-credit", excessCents };
}

export const customerStatuses = [
  {
    customerStatus: "BLOCKED",
    reason: /(cliente|status|situação)[^.]{0,60}bloquead/i,
  },
  {
    customerStatus: "INACTIVE",
    reason: /(cliente|status|situação)[^.]{0,60}inativ/i,
  },
  {
    customerStatus: "PROSPECT",
    reason: /(cliente|status|situação)[^.]{0,60}prospec/i,
  },
] as const;

// `undefined` drops the field from the JSON payload.
export const malformedDecisions: { name: string; creditDecision: unknown }[] = [
  { name: "a missing decision", creditDecision: undefined },
  { name: "a null decision", creditDecision: null },
  { name: "an unknown kind", creditDecision: { kind: "approved" } },
  {
    name: "a status block without status",
    creditDecision: { kind: "customer-not-active" },
  },
  {
    name: "a status block for an active customer",
    creditDecision: { kind: "customer-not-active", customerStatus: "ACTIVE" },
  },
  {
    name: "an amount block without excess",
    creditDecision: { kind: "insufficient-credit" },
  },
  {
    name: "a zero excess",
    creditDecision: { kind: "insufficient-credit", excessCents: 0 },
  },
  {
    name: "a negative excess",
    creditDecision: { kind: "insufficient-credit", excessCents: -300 },
  },
  {
    name: "a fractional excess",
    creditDecision: { kind: "insufficient-credit", excessCents: 1.5 },
  },
  {
    name: "a textual excess",
    creditDecision: { kind: "insufficient-credit", excessCents: "300" },
  },
];
