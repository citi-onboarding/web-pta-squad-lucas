import type { ContractProposal } from "../types/contract-proposal";
import { CONTRACT_FIELDS } from "./contract-form";
import type { ContractField, ContractFormValues } from "./contract-form";
import { proposalFieldLabels } from "./proposal-texts";
import type { ProposalField } from "./proposal-texts";

// The ten values of the proposal, in form order.
export const PROPOSAL_VALUES = Object.keys(
  proposalFieldLabels,
) as ProposalField[];

function hasWarning(value: ProposalField, proposal: ContractProposal) {
  return proposal.warnings.some((warning) => warning.field === value);
}

// A value named by a warning, or a customer that a person must choose.
export function needsAttention(
  value: ProposalField,
  proposal: ContractProposal,
) {
  return (
    hasWarning(value, proposal) ||
    (value === "customer" && proposal.proposed.customer.outcome !== "confirmed")
  );
}

const formKeys: Record<ContractField, keyof ContractFormValues> = {
  number: "number",
  customer: "customer",
  startDate: "startDate",
  endDate: "endDate",
  noticeDays: "noticeDays",
  autoRenew: "autoRenew",
  hasAmendment: "hasAmendment",
  paymentTerms: "paymentTerms",
  minVolumeCents: "minVolume",
};

// The values that differ from those the proposal filled in, in form order.
export function changedValues(
  initial: ContractFormValues,
  current: ContractFormValues,
): ContractField[] {
  return CONTRACT_FIELDS.filter((field) => {
    const key = formKeys[field];

    return key === "customer"
      ? initial.customer?.id !== current.customer?.id
      : initial[key] !== current[key];
  });
}

// The surface of a value: an error first, then a change, then a check.
export type ValueState = "default" | "attention" | "changed" | "error";

export function valueState(flags: {
  error?: boolean;
  changed?: boolean;
  attention?: boolean;
}): ValueState {
  if (flags.error) {
    return "error";
  }

  if (flags.changed) {
    return "changed";
  }

  return flags.attention ? "attention" : "default";
}
