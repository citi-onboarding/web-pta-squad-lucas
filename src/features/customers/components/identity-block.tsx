import { formatCnpj } from "../lib/format-cnpj";
import { cardTexts, commonTexts, fieldLabels } from "../lib/texts";
import type { CustomerCard } from "../types/customer";

type IdentityBlockProps = { customer: CustomerCard; showSeller: boolean };

const label = "text-text-secondary text-xs";
const value = "text-text-primary mt-0.5 text-sm font-medium break-words";

// Code, segment and status are in the header.
export function IdentityBlock({ customer, showSeller }: IdentityBlockProps) {
  return (
    <dl className="border-border-default bg-surface-card grid grid-cols-1 gap-x-6 gap-y-3 rounded-lg border px-5 py-3.5 sm:grid-cols-2 lg:grid-cols-3">
      <div className="min-w-0">
        <dt className={label}>{fieldLabels.cnpj}</dt>
        <dd className={`${value} tabular-nums`}>{formatCnpj(customer.cnpj)}</dd>
      </div>
      <div className="min-w-0">
        <dt className={label}>{fieldLabels.city}</dt>
        <dd className={value}>
          {customer.city}/{customer.state}
        </dd>
      </div>
      {showSeller ? (
        <div className="min-w-0">
          <dt className={label}>{fieldLabels.seller}</dt>
          <dd className={value}>
            {customer.seller?.name ?? commonTexts.noSeller}
            {/* Without an account, the ERP name is the only clue to the seller. */}
            {!customer.seller && customer.erpSellerName ? (
              <span className="text-text-secondary block text-xs font-normal">
                {cardTexts.erpSeller} {customer.erpSellerName}
              </span>
            ) : null}
          </dd>
        </div>
      ) : null}
    </dl>
  );
}
