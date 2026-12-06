import { formatCnpj } from "../lib/format-cnpj";
import { cardTexts, commonTexts, fieldLabels } from "../lib/texts";
import type { CustomerCard } from "../types/customer";
import { cardSurface } from "./card-surface";
import { LabeledValue } from "./labeled-value";

type IdentityBlockProps = { customer: CustomerCard; showSeller: boolean };

const field = "min-w-0 flex-[1_1_12.5rem]";

// Code and status are in the header.
export function IdentityBlock({ customer, showSeller }: IdentityBlockProps) {
  return (
    <dl className={`${cardSurface} flex flex-wrap gap-x-6 gap-y-5 px-6 py-5`}>
      <LabeledValue
        className={field}
        label={fieldLabels.cnpj}
        valueClassName="tabular-nums"
      >
        {formatCnpj(customer.cnpj)}
      </LabeledValue>
      <LabeledValue className={field} label={fieldLabels.city}>
        {customer.city}/{customer.state}
      </LabeledValue>
      <LabeledValue className={field} label={cardTexts.segment}>
        {customer.segment}
      </LabeledValue>
      {showSeller ? (
        <LabeledValue className={field} label={fieldLabels.seller}>
          {customer.seller?.name ?? commonTexts.noSeller}
          {/* Without an account, the ERP name is the only clue to the seller. */}
          {!customer.seller && customer.erpSellerName ? (
            <p className="text-muted mt-1 text-sm font-normal">
              {cardTexts.erpSeller} {customer.erpSellerName}
            </p>
          ) : null}
        </LabeledValue>
      ) : null}
    </dl>
  );
}
