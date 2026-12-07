import type { ReactNode } from "react";

import type { TriageCustomer } from "../types/customer-decision";
import { CustomerDetails } from "./customer-details";
import { focusRing } from "./proposal-styles";

type CustomerRadioProps = {
  customer: TriageCustomer;
  groupName: string;
  checked: boolean;
  onChoose: (customer: TriageCustomer) => void;
  invalid?: boolean;
  // What follows the customer's details, such as the status.
  children?: ReactNode;
};

export function CustomerRadio({
  customer,
  groupName,
  checked,
  onChoose,
  invalid = false,
  children,
}: CustomerRadioProps) {
  return (
    <label className="mt-2 flex items-start gap-2">
      <input
        aria-invalid={invalid || undefined}
        checked={checked}
        className={`mt-1 ${focusRing}`}
        name={groupName}
        onChange={() => onChoose(customer)}
        type="radio"
      />
      <span className="min-w-0">
        <CustomerDetails customer={customer} />
        {children}
      </span>
    </label>
  );
}
