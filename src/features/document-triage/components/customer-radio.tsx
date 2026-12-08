import type { ReactNode } from "react";

import type { TriageCustomer } from "../types/customer-decision";
import { CustomerDetails } from "./customer-details";
import { besideSaveBar, focusRing } from "./proposal-styles";

type CustomerRadioProps = {
  customer: TriageCustomer;
  groupName: string;
  checked: boolean;
  onChoose: (customer: TriageCustomer) => void;
  invalid?: boolean;
  // What follows the customer's details, such as the status.
  children?: ReactNode;
};

// ".opt": a customer to choose; ".opt.sel" once chosen.
export function CustomerRadio({
  customer,
  groupName,
  checked,
  onChoose,
  invalid = false,
  children,
}: CustomerRadioProps) {
  return (
    <label className="border-line has-checked:border-highlight-line has-checked:bg-highlight hover:border-proposal-border-input rounded-proposal-control bg-surface-card mt-2 flex min-w-0 cursor-pointer items-start gap-2.5 border px-[11px] py-[9px] text-sm motion-safe:transition-colors motion-safe:duration-(--proposal-duration-quick)">
      <input
        aria-invalid={invalid || undefined}
        checked={checked}
        className={`accent-brand-navy mt-[3px] size-4 shrink-0 ${besideSaveBar} ${focusRing}`}
        name={groupName}
        onChange={() => onChoose(customer)}
        type="radio"
      />
      <span className="min-w-0 [overflow-wrap:anywhere]">
        <CustomerDetails customer={customer} tabularDigits />
        {children}
      </span>
    </label>
  );
}
