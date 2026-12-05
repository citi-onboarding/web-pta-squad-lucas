import { z } from "zod";

export const customerStatusSchema = z.enum([
  "ACTIVE",
  "BLOCKED",
  "INACTIVE",
  "PROSPECT",
]);

const customerSummarySchema = z.object({
  id: z.uuid(),
  erpId: z.string(),
  name: z.string(),
  cnpj: z.string(),
  city: z.string(),
  state: z.string(),
  segment: z.string(),
  status: customerStatusSchema,
  seller: z.object({ id: z.uuid(), name: z.string() }).nullable(),
});

export const customerSearchSchema = z.object({
  customers: z.array(customerSummarySchema),
});

export type CustomerStatus = z.infer<typeof customerStatusSchema>;
export type CustomerSummary = z.infer<typeof customerSummarySchema>;

// Who is asking: the server's answer depends on the portfolio and the role.
export type CustomerReader = {
  id: string;
  role: "SELLER" | "MANAGER" | "FINANCE" | "ADMIN";
};
