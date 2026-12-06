import { formatCnpj } from "../lib/format-cnpj";
import type { TriageCustomer } from "../types/customer-decision";

// A customer's name, ERP code, and formatted CNPJ, as received.
export function CustomerDetails({ customer }: { customer: TriageCustomer }) {
  return (
    <>
      <strong>{customer.name}</strong> · código {customer.erpId} · CNPJ{" "}
      {formatCnpj(customer.cnpj)}
    </>
  );
}
