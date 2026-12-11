import { z } from "zod";

import { absoluteTimestampSchema } from "@/shared/lib/absolute-timestamp";

// The backend cuts refused names here: a longer one means the contract broke.
const MAX_REFUSED_NAME_LENGTH = 64;

// A whole, safe integer of zero or more.
const countSchema = z.number().int().min(0);

// Mirrors one run of GET /api/v1/triage/runs in pta-api.
export const agentRunSchema = z.object({
  id: z.string(),
  startedAt: absoluteTimestampSchema,
  documentType: z.enum(["order", "contract", "other"]).nullable(),
  result: z.enum([
    "success",
    "unreadable_pdf",
    "timeout",
    "turns_exhausted",
    "invalid_answer",
    "provider_error",
    "internal_error",
  ]),
  toolsCalled: z.array(z.string()),
  // Counted in code points, so that an emoji is one character.
  toolsRefused: z.array(
    z
      .string()
      .refine((name) => Array.from(name).length <= MAX_REFUSED_NAME_LENGTH),
  ),
  durationMs: z.number().int(),
  inputTokens: countSchema,
  outputTokens: countSchema,
  estimatedCostMicrocents: countSchema.nullable(),
});

export const agentRunHistorySchema = z.object({
  averageCostPerDocumentMicrocents: countSchema.nullable(),
  runs: z.array(agentRunSchema),
});

export type AgentRun = z.output<typeof agentRunSchema>;
export type AgentRunHistory = z.output<typeof agentRunHistorySchema>;
