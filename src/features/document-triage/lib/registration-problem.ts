import { registrationProblemSchema } from "../types/contract-registration";
import type { ContractField } from "./contract-form";
import { CONTRACT_FIELDS } from "./contract-form";

// The body fields of the registration, by the form field that holds them.
const fieldOfPath: Record<string, ContractField> = {
  number: "number",
  customerId: "customer",
  startDate: "startDate",
  endDate: "endDate",
  noticeDays: "noticeDays",
  autoRenew: "autoRenew",
  hasAmendment: "hasAmendment",
  paymentTerms: "paymentTerms",
  minVolumeCents: "minVolumeCents",
};

// The form fields a `400` names, in form order. Only the paths are read; a body
// that cannot be read names no field.
export function problemFields(body: unknown): ContractField[] {
  const problem = registrationProblemSchema.safeParse(body);

  if (!problem.success) {
    return [];
  }

  const named = new Set(
    (problem.data.errors ?? []).map(
      ({ path }) => fieldOfPath[path.split(".")[0]!],
    ),
  );

  return CONTRACT_FIELDS.filter((field) => named.has(field));
}
