import { z } from "zod";

import { absoluteTimestampSchema } from "@/shared/lib/absolute-timestamp";

// Mirrors `SyncRun` in pta-api (GET /api/v1/sync/runs).
export const syncRunSchema = z.object({
  id: z.string(),
  kind: z.enum(["AUTOMATIC", "MANUAL"]),
  startedAt: absoluteTimestampSchema,
  finishedAt: absoluteTimestampSchema.nullable(),
  result: z.enum(["SUCCESS", "PARTIAL", "FAILED", "RATE_LIMITED"]).nullable(),
  recordsRead: z.number().int().min(0),
  recordsChanged: z.number().int().min(0),
  errorDetail: z.string().nullable(),
});

export const syncRunListSchema = z.array(syncRunSchema);

export type SyncRun = z.output<typeof syncRunSchema>;
