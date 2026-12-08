import { describe, expect, it } from "vitest";

import { formValuesFromProposal } from "../lib/contract-form";
import {
  PROPOSAL_VALUES,
  changedValues,
  needsAttention,
  valueState,
} from "../lib/proposal-marks";
import type { ContractProposal } from "../types/contract-proposal";
import { contractCustomers, contractProposals } from "./contract-fixtures";

const { ipojuca } = contractProposals;

function withCustomer(
  customer: ContractProposal["proposed"]["customer"],
): ContractProposal {
  return { ...ipojuca, proposed: { ...ipojuca.proposed, customer } };
}

describe("values of the proposal", () => {
  it("lists the ten values in form order", () => {
    expect(PROPOSAL_VALUES).toEqual([
      "number",
      "customer",
      "startDate",
      "endDate",
      "noticeDays",
      "noticeDeadline",
      "autoRenew",
      "hasAmendment",
      "paymentTerms",
      "minVolumeCents",
    ]);
  });
});

describe("values that need attention", () => {
  it("marks the values named by a warning", () => {
    expect(
      PROPOSAL_VALUES.filter((value) => needsAttention(value, ipojuca)),
    ).toEqual(["startDate", "endDate"]);
  });

  it("marks a customer that is not confirmed, even with no warning", () => {
    const proposal = withCustomer({
      outcome: "not_found",
      match: null,
      options: [],
    });

    expect(needsAttention("customer", proposal)).toBe(true);
  });

  it("does not mark anything for a warning without a field", () => {
    const proposal: ContractProposal = {
      ...contractProposals.beloJardim,
      warnings: [{ code: "amendment_order_uncertain", field: null }],
    };

    expect(
      PROPOSAL_VALUES.filter((value) => needsAttention(value, proposal)),
    ).toEqual([]);
  });
});

describe("changed values", () => {
  const initial = formValuesFromProposal(ipojuca.proposed);

  it("finds none in the proposal as filled", () => {
    expect(changedValues(initial, initial)).toEqual([]);
  });

  it("lists the changed values and the customer in form order", () => {
    expect(
      changedValues(initial, {
        ...initial,
        noticeDays: "20",
        customer: contractCustomers.sobral,
        minVolume: "40.000,00",
        autoRenew: true,
      }),
    ).toEqual(["customer", "noticeDays", "autoRenew", "minVolumeCents"]);
  });

  it("counts a value typed back to the proposal as unchanged", () => {
    expect(
      changedValues(initial, { ...initial, number: "CF-2025-019" }),
    ).toEqual([]);
  });
});

describe("state of a value", () => {
  it.each([
    [{ error: true, changed: true, attention: true }, "error"],
    [{ changed: true, attention: true }, "changed"],
    [{ attention: true }, "attention"],
    [{}, "default"],
  ] as const)("shows %o in the %s state", (flags, state) => {
    expect(valueState(flags)).toBe(state);
  });
});
