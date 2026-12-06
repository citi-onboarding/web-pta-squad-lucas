import { fieldLabels, statusLabels } from "../lib/texts";
import type { CustomerCard, CustomerStatus } from "../types/customer";
import { NewOrderAction } from "./new-order-action";

// Decorative: the status word is always written beside it.
const statusDot: Record<CustomerStatus, string> = {
  ACTIVE: "bg-status-active",
  BLOCKED: "bg-status-blocked",
  INACTIVE: "bg-status-inactive",
  PROSPECT: "bg-status-prospect",
};

const chip =
  "inline-flex items-center gap-2 rounded-full bg-brand-navy-raised px-3 py-1.5 text-[13px]";
const chipLabel = "inline-flex items-center gap-2 text-on-navy-muted";
const chipValue = "font-semibold text-white";

export function CustomerHeader({ customer }: { customer: CustomerCard }) {
  return (
    <header className="bg-brand-navy flex flex-wrap items-center justify-between gap-5 rounded-2xl px-6 py-7 sm:px-8">
      <div className="flex min-w-0 flex-[1_1_18rem] flex-col gap-3.5">
        <h1 className="text-3xl leading-tight font-bold break-words text-white">
          {customer.name}
        </h1>
        <dl className="flex flex-wrap gap-2.5">
          <div className={chip}>
            <dt className={chipLabel}>{fieldLabels.code}</dt>
            <dd className={`${chipValue} break-all`}>{customer.erpId}</dd>
          </div>
          <div className={chip}>
            <dt className={chipLabel}>
              <span
                aria-hidden="true"
                className={`size-2 rounded-full ${statusDot[customer.status]}`}
              />
              {fieldLabels.status}
            </dt>
            <dd className={chipValue}>{statusLabels[customer.status]}</dd>
          </div>
        </dl>
      </div>
      <NewOrderAction customer={customer} />
    </header>
  );
}
