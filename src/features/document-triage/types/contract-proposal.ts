import { z } from "zod";

import { customerDecisionSchema } from "./customer-decision";

const documentText = z.string().max(500).nullable();
const calendarDay = z.iso.date().nullable();
const wholeNumber = z.int().min(0).nullable();

export const warningCodes = [
  "missing",
  "not_converted",
  "end_date_from_term",
  "start_date_from_signing",
  "amendment_applied",
  "amendment_order_uncertain",
  "end_before_start",
] as const;

export const warningFields = [
  "number",
  "customer",
  "startDate",
  "endDate",
  "noticeDays",
  "paymentTerms",
  "minVolumeCents",
] as const;

// Mirrors `contractProposal` of the `200` answer of POST /api/v1/triage.
export const contractProposalSchema = z.object({
  asWritten: z.object({
    number: documentText,
    customerName: documentText,
    customerCnpj: documentText,
    signingDate: documentText,
    start: documentText,
    end: documentText,
    term: documentText,
    noticePeriod: documentText,
    paymentTerms: documentText,
    minMonthlyVolume: documentText,
    renewal: documentText,
    statesAutomaticRenewal: z.boolean(),
    amendments: z
      .array(
        z.object({
          signingDate: documentText,
          end: documentText,
          minMonthlyVolume: documentText,
        }),
      )
      .max(10),
  }),
  proposed: z.object({
    number: z.string().nullable(),
    customer: customerDecisionSchema,
    startDate: calendarDay,
    endDate: calendarDay,
    noticeDays: wholeNumber,
    noticeDeadline: calendarDay,
    autoRenew: z.boolean(),
    hasAmendment: z.boolean(),
    paymentTerms: z.string().nullable(),
    minVolumeCents: wholeNumber,
  }),
  warnings: z.array(
    z.object({
      code: z.enum(warningCodes),
      field: z.enum(warningFields).nullable(),
    }),
  ),
});

export type ContractProposal = z.output<typeof contractProposalSchema>;
export type ProposedContract = ContractProposal["proposed"];
export type AsWritten = ContractProposal["asWritten"];
export type WarningCode = (typeof warningCodes)[number];
