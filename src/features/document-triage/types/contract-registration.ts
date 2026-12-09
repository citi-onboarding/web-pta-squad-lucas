import { z } from "zod";

// The body of POST /api/v1/contracts, as the backend validates it.
export const contractRegistrationBodySchema = z.strictObject({
  number: z.string().trim().min(1).max(40),
  customerId: z.uuid(),
  startDate: z.iso.date(),
  endDate: z.iso.date(),
  noticeDays: z.int().min(0).max(365),
  autoRenew: z.boolean(),
  hasAmendment: z.boolean(),
  paymentTerms: z.string().trim().min(1).max(500),
  minVolumeCents: z.int().min(0).max(2_147_483_647),
});

// The `201` answer: the stored contract as a contract list entry.
export const registeredContractSchema = z.object({
  id: z.string(),
  number: z.string(),
  customer: z.object({ code: z.string(), name: z.string() }),
  endDate: z.iso.date(),
  noticeDays: z.int(),
  noticeDeadline: z.iso.date(),
  autoRenew: z.boolean(),
  hasAmendment: z.boolean(),
  status: z.object({
    kind: z.enum(["EXPIRED", "NOTICE_OVERDUE", "NOTIFY_BY", "ON_TRACK"]),
  }),
  daysUntilDeadline: z.int(),
});

// Only the paths of a `400` problem body are read; its texts are never shown.
export const registrationProblemSchema = z.object({
  errors: z.array(z.object({ path: z.string() })).optional(),
});

export type ContractRegistrationBody = z.output<
  typeof contractRegistrationBodySchema
>;
export type RegisteredContract = z.output<typeof registeredContractSchema>;
