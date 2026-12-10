import { z } from "zod";

import { absoluteTimestampSchema } from "@/shared/lib/absolute-timestamp";

// A whole, safe integer of zero or more.
const countSchema = z.number().int().min(0);

// A whole, safe integer of one or more.
const positiveCountSchema = z.number().int().positive();

const outcomeSchema = z.enum(["PENDING", "DISCARDED", "ERP_PREVAILED"]);

const issueSummarySchema = z.object({
  id: z.uuid(),
  rowNumber: positiveCountSchema,
  key: z.string().nullable(),
});

const issueGroupSchema = z.object({
  problemType: z.string(),
  outcome: outcomeSchema.nullable(),
  count: positiveCountSchema,
  issues: z.array(issueSummarySchema),
});

const loadFileSchema = z.object({
  sourceFile: z.string().min(1),
  readCount: countSchema,
  loadedCount: countSchema,
  correctedCount: countSchema,
  discardedCount: countSchema,
  pendingCount: countSchema,
  correctionsByType: z.array(
    z.object({ correctionType: z.string(), count: positiveCountSchema }),
  ),
  issueGroups: z.array(issueGroupSchema),
});

// Mirrors GET /api/v1/historical-load/report (back end design D5).
export const loadReportSchema = z
  .object({
    run: z
      .object({ runId: z.uuid(), recordedAt: absoluteTimestampSchema })
      .nullable(),
    files: z.array(loadFileSchema),
  })
  .refine((report) => report.run !== null || report.files.length === 0, {
    message: "Files without a recorded run are outside the contract.",
    path: ["files"],
  });

// Mirrors GET /api/v1/historical-load/issues/{id}. The original row keeps the
// column order of the spreadsheet.
export const loadIssueSchema = z.object({
  id: z.uuid(),
  runId: z.uuid(),
  sourceFile: z.string().min(1),
  rowNumber: positiveCountSchema,
  problemType: z.string(),
  outcome: outcomeSchema.nullable(),
  key: z.string().nullable(),
  row: z.record(z.string(), z.string().nullable()).nullable(),
});

export type LoadOutcome = z.output<typeof outcomeSchema>;
export type LoadReport = z.output<typeof loadReportSchema>;
export type LoadFile = LoadReport["files"][number];
export type IssueGroup = LoadFile["issueGroups"][number];
export type LoadIssue = z.output<typeof loadIssueSchema>;

// A problem chosen in the report, with what its dialog shows before the
// detail answers.
export type ChosenIssue = {
  id: string;
  sourceFile: string;
  rowNumber: number;
  problemType: string;
  outcome: LoadOutcome | null;
};
