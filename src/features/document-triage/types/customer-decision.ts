import { z } from "zod";

export const triageCustomerSchema = z.object({
  // Sent back as the customerId of the registration.
  id: z.uuid(),
  erpId: z.string(),
  name: z.string(),
  cnpj: z.string(),
});

// The published schema allows a null match; a confirmed outcome must have one.
export const customerDecisionSchema = z
  .object({
    outcome: z.enum(["confirmed", "needs_choice", "not_found"]),
    match: triageCustomerSchema.nullable(),
    options: z.array(triageCustomerSchema).max(10),
  })
  .refine(({ outcome, match }) => outcome !== "confirmed" || match !== null, {
    path: ["match"],
  });

export type TriageCustomer = z.output<typeof triageCustomerSchema>;
export type CustomerDecision = z.output<typeof customerDecisionSchema>;
