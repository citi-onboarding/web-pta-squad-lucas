import { z } from "zod";

import { parseWallClock } from "@/shared/lib/datetime";

const calendarDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => {
    try {
      parseWallClock(`${value}T00:00:00`);
      return true;
    } catch {
      return false;
    }
  }, "Invalid calendar date.");

export const contractStatusKinds = [
  "EXPIRED",
  "NOTICE_OVERDUE",
  "NOTIFY_BY",
  "ON_TRACK",
] as const;

export const contractSchema = z.object({
  id: z.string(),
  number: z.string(),
  customer: z.object({ code: z.string(), name: z.string() }),
  endDate: calendarDate,
  noticeDays: z.number(),
  noticeDeadline: calendarDate,
  autoRenew: z.boolean(),
  hasAmendment: z.boolean(),
  status: z.object({ kind: z.enum(contractStatusKinds) }),
  daysUntilDeadline: z.number(),
});

export const contractListSchema = z.array(contractSchema);

export type Contract = z.infer<typeof contractSchema>;
export type ContractStatusKind = Contract["status"]["kind"];
