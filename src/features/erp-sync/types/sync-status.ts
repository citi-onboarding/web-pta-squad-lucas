import { z } from "zod";

import { absoluteTimestampSchema } from "./absolute-timestamp";

// Mirrors `SyncStatus` in pta-api (GET /api/v1/sync/status).
export const syncStatusSchema = z.object({
  lastSuccessfulSyncAt: absoluteTimestampSchema.nullable(),
  running: z.boolean(),
  erpAvailable: z.boolean().nullable(),
});

export type SyncStatus = z.output<typeof syncStatusSchema>;
