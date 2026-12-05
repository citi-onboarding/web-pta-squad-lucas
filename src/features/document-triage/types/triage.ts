import { z } from "zod";

const customerSchema = z.object({
  id: z.string(),
  erpId: z.string(),
  name: z.string(),
  cnpj: z.string(),
});

// The published schema allows a null match; a confirmed outcome must have one.
const customerDecisionSchema = z
  .object({
    outcome: z.enum(["confirmed", "needs_choice", "not_found"]),
    match: customerSchema.nullable(),
    options: z.array(customerSchema).max(10),
  })
  .refine(({ outcome, match }) => outcome !== "confirmed" || match !== null, {
    path: ["match"],
  });

// Mirrors the `200` answer of POST /api/v1/triage in pta-api.
export const triageResultSchema = z.object({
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
});

export type TriageResult = z.output<typeof triageResultSchema>;
