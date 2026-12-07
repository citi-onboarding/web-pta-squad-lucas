import { LineIcon } from "@/shared/components/line-icon";

import { fieldLabels, statusLabels } from "../lib/texts";
import type { CustomerCard, CustomerStatus } from "../types/customer";
import { NewOrderAction, NewOrderReason } from "./new-order-action";

// Decorative: the status word is always written beside it.
const statusDot: Record<CustomerStatus, string> = {
  ACTIVE: "bg-status-active",
  BLOCKED: "bg-status-blocked",
  INACTIVE: "bg-status-inactive",
  PROSPECT: "bg-status-prospect",
};

export function CustomerHeader({ customer }: { customer: CustomerCard }) {
  return (
    <header className="bg-surface-institutional flex flex-wrap items-center justify-between gap-x-5 gap-y-3 rounded-lg px-5 py-4">
      <div className="flex min-w-0 flex-[1_1_18rem] items-start gap-3">
        <span className="mt-1">
          <LineIcon name="building" size="h-6 w-6" />
        </span>
        <div className="min-w-0">
          <h1 className="text-2xl leading-8 font-semibold tracking-tight break-words text-white">
            {customer.name}
          </h1>
          <dl className="text-on-navy-muted mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            <div className="flex gap-1.5">
              <dt className="sr-only">{fieldLabels.code}</dt>
              <dd className="font-mono tabular-nums">{customer.erpId}</dd>
            </div>
            <div className="flex gap-1.5">
              <dt className="sr-only">Segmento</dt>
              <dd>{customer.segment}</dd>
            </div>
            <div className="flex items-center gap-2">
              <dt className="sr-only">{fieldLabels.status}</dt>
              <dd className="inline-flex items-center gap-2 font-medium text-white">
                <span
                  aria-hidden="true"
                  className={`size-2 rounded-full ${statusDot[customer.status]}`}
                />
                {statusLabels[customer.status]}
              </dd>
            </div>
          </dl>
          <NewOrderReason customer={customer} />
        </div>
      </div>
      <NewOrderAction customer={customer} />
    </header>
  );
}
