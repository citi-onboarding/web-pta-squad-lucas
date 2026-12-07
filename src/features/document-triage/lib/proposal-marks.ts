import type { ContractProposal } from "../types/contract-proposal";
import { CONTRACT_FIELDS } from "./contract-form";
import type { ContractField, ContractFormValues } from "./contract-form";
import { proposalFieldLabels } from "./proposal-texts";
import type { ProposalField } from "./proposal-texts";

// The ten values of the proposal, in form order.
export const PROPOSAL_VALUES = Object.keys(
  proposalFieldLabels,
) as ProposalField[];

export type ValueSource = "document" | "calculated";

function hasWarning(
  value: ProposalField,
  proposal: ContractProposal,
  code?: ContractProposal["warnings"][number]["code"],
) {
  return proposal.warnings.some(
    (warning) =>
      warning.field === value && (code === undefined || warning.code === code),
  );
}

// Where a value came from: read in the document, calculated from other
// values, or neither (missing, a customer to choose, or no renewal clause).
export function valueSource(
  value: ProposalField,
  proposal: ContractProposal,
): ValueSource | null {
  const { proposed, asWritten } = proposal;

  switch (value) {
    case "noticeDeadline":
      return proposed.noticeDeadline === null ? null : "calculated";
    case "customer":
      return proposed.customer.outcome === "confirmed" ? "document" : null;
    case "autoRenew":
      return asWritten.renewal === null ? null : "document";
    case "hasAmendment":
      return "document";
    case "startDate":
      if (proposed.startDate === null) {
        return null;
      }

      return hasWarning(value, proposal, "start_date_from_signing")
        ? "calculated"
        : "document";
    case "endDate":
      if (proposed.endDate === null) {
        return null;
      }

      return hasWarning(value, proposal, "end_date_from_term")
        ? "calculated"
        : "document";
    default:
      return proposed[value] === null ? null : "document";
  }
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

export function proposalCounts(
  proposal: ContractProposal,
  changed: readonly ProposalField[],
) {
  const sources = PROPOSAL_VALUES.map((value) => valueSource(value, proposal));

  return {
    document: sources.filter((source) => source === "document").length,
    calculated: sources.filter((source) => source === "calculated").length,
    attention: PROPOSAL_VALUES.filter((value) =>
      needsAttention(value, proposal),
    ).length,
    changed: changed.length,
  };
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
