import { z } from "zod";

import { contractProposalSchema } from "./contract-proposal";
import { customerDecisionSchema } from "./customer-decision";

// Mirrors the `200` answer of POST /api/v1/triage in pta-api.
export const triageResultSchema = z
  .object({
    classification: z.enum(["order", "contract", "other"]),
    reason: z.string().min(1),
    customer: customerDecisionSchema,
    notes: z.array(z.string()),
    steps: z.array(
      z.object({
        kind: z.enum(["read", "query", "conclusion"]),
        description: z.string().min(1),
      }),
    ),
    contractProposal: contractProposalSchema.nullable(),
  })
  // A contract always carries its proposal; nothing else carries one.
  .refine(
    ({ classification, contractProposal }) =>
      (classification === "contract") === (contractProposal !== null),
    { path: ["contractProposal"] },
  );

export type TriageResult = z.output<typeof triageResultSchema>;
