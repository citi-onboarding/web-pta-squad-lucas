import { formatCnpj } from "../lib/format-cnpj";
import type { TriageCustomer } from "../types/customer-decision";

// A customer's name, ERP code, and formatted CNPJ, as received. The contract
// proposal shows the code and the CNPJ in fixed-width digits.
export function CustomerDetails({
  customer,
  monoDigits = false,
}: {
  customer: TriageCustomer;
  monoDigits?: boolean;
}) {
  if (!monoDigits) {
    return (
      <>
        <strong>{customer.name}</strong> · código {customer.erpId} · CNPJ{" "}
        {formatCnpj(customer.cnpj)}
      </>
    );
  }

  return (
    <>
      <strong>{customer.name}</strong> · código{" "}
      <span className="font-mono tabular-nums">{customer.erpId}</span> · CNPJ{" "}
      <span className="font-mono tabular-nums">
        {formatCnpj(customer.cnpj)}
      </span>
    </>
  );
}
