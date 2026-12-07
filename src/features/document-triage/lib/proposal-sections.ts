import type { ProposalField } from "./proposal-texts";

export type ProposalSectionKey = "contract" | "customer" | "term" | "payment";

export type ProposalSection = {
  key: ProposalSectionKey;
  title: string;
  values: readonly ProposalField[];
};

// The four sections of the proposal, each with its values in form order.
export const PROPOSAL_SECTIONS: readonly ProposalSection[] = [
  { key: "contract", title: "Dados do contrato", values: ["number"] },
  { key: "customer", title: "Cliente", values: ["customer"] },
  {
    key: "term",
    title: "Vigência e prazos",
    values: [
      "startDate",
      "endDate",
      "noticeDays",
      "noticeDeadline",
      "autoRenew",
      "hasAmendment",
    ],
  },
  {
    key: "payment",
    title: "Pagamento e volume",
    values: ["paymentTerms", "minVolumeCents"],
  },
];

export function proposalSection(key: ProposalSectionKey) {
  return PROPOSAL_SECTIONS.find((section) => section.key === key)!;
}

// Shown in large type: the dates and the deadline also in fixed-width digits.
export const KEY_DAYS: readonly ProposalField[] = [
  "startDate",
  "endDate",
  "noticeDeadline",
];
