import { formatCnpj } from "../lib/format-cnpj";
import type { TriageCustomer } from "../types/customer-decision";

// A customer's name, ERP code, and formatted CNPJ, as received. The contract
// proposal lines up the digits of the code and the CNPJ.
export function CustomerDetails({
  customer,
  tabularDigits = false,
}: {
  customer: TriageCustomer;
  tabularDigits?: boolean;
}) {
  if (!tabularDigits) {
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
      <span className="tabular-nums">{customer.erpId}</span> · CNPJ{" "}
      <span className="tabular-nums">{formatCnpj(customer.cnpj)}</span>
    </>
  );
}
