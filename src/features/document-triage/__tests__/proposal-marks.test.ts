import { describe, expect, it } from "vitest";

import { formValuesFromProposal } from "../lib/contract-form";
import {
  PROPOSAL_VALUES,
  changedValues,
  needsAttention,
  proposalCounts,
  valueSource,
  valueState,
} from "../lib/proposal-marks";
import type { ContractProposal } from "../types/contract-proposal";
import {
  contractCustomers,
  contractProposals,
  emptyProposal,
} from "./contract-fixtures";

const { ipojuca, surubim, palmares } = contractProposals;

function withCustomer(
  customer: ContractProposal["proposed"]["customer"],
): ContractProposal {
  return { ...ipojuca, proposed: { ...ipojuca.proposed, customer } };
}

describe("source of each value", () => {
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

  it("tells the calculated Ipojuca values from those of the document", () => {
    expect(
      Object.fromEntries(
        PROPOSAL_VALUES.map((value) => [value, valueSource(value, ipojuca)]),
      ),
    ).toEqual({
      number: "document",
      customer: "document",
      startDate: "calculated",
      endDate: "calculated",
      noticeDays: "document",
      noticeDeadline: "calculated",
      autoRenew: "document",
      hasAmendment: "document",
      paymentTerms: "document",
      minVolumeCents: "document",
    });
  });

  it("takes a value of the most recent amendment as from the document", () => {
    expect(valueSource("endDate", surubim)).toBe("document");
    expect(valueSource("minVolumeCents", surubim)).toBe("document");
  });

  it("gives no source to a missing value, an unconfirmed customer, or renewal without a clause", () => {
    for (const value of PROPOSAL_VALUES.filter(
      (candidate) => candidate !== "hasAmendment",
    )) {
      expect(valueSource(value, emptyProposal), value).toBeNull();
    }
    expect(valueSource("hasAmendment", emptyProposal)).toBe("document");
  });

  it("gives no source to a customer to choose", () => {
    const proposal = withCustomer({
      outcome: "needs_choice",
      match: null,
      options: [contractCustomers.sobral, contractCustomers.ipojuca],
    });

    expect(valueSource("customer", proposal)).toBeNull();
  });

  it("takes automatic renewal stated in the document as from the document", () => {
    expect(valueSource("autoRenew", palmares)).toBe("document");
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

describe("counts of the summary", () => {
  it("counts the Ipojuca proposal", () => {
    expect(proposalCounts(ipojuca, [])).toEqual({
      document: 7,
      calculated: 3,
      attention: 2,
      changed: 0,
    });
  });

  it("counts a proposal with every value missing", () => {
    expect(proposalCounts(emptyProposal, [])).toEqual({
      document: 1,
      calculated: 0,
      attention: 7,
      changed: 0,
    });
  });

  it("counts the changed values", () => {
    expect(proposalCounts(ipojuca, ["customer", "noticeDays"]).changed).toBe(2);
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
