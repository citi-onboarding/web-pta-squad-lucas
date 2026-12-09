import { z } from "zod";

// The fields the contract form reads from GET /api/v1/customers?q=.
export const customerSearchSchema = z.object({
  customers: z.array(
    z.object({
      // Sent back as the customerId of the registration.
      id: z.uuid(),
      erpId: z.string(),
      name: z.string(),
      cnpj: z.string(),
      status: z.enum(["ACTIVE", "BLOCKED", "INACTIVE", "PROSPECT"]),
    }),
  ),
});

export type SearchedCustomer = z.output<
  typeof customerSearchSchema
>["customers"][number];

// Who is asking: the server's answer depends on the portfolio and the role.
export type CustomerReader = {
  id: string;
  role: "SELLER" | "MANAGER" | "FINANCE" | "ADMIN";
};
