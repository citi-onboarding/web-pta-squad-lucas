import { formatCnpj } from "../lib/format-cnpj";
import {
  cardTexts,
  commonTexts,
  fieldLabels,
  statusLabels,
} from "../lib/texts";
import type { CustomerCard } from "../types/customer";
import { LabeledValue } from "./labeled-value";

type IdentityBlockProps = { customer: CustomerCard; showSeller: boolean };

export function IdentityBlock({ customer, showSeller }: IdentityBlockProps) {
  return (
    <dl className="mt-3 grid gap-3 sm:grid-cols-2">
      <LabeledValue label={fieldLabels.code}>{customer.erpId}</LabeledValue>
      <LabeledValue label={fieldLabels.cnpj}>
        {formatCnpj(customer.cnpj)}
      </LabeledValue>
      <LabeledValue label={fieldLabels.city}>
        {customer.city}/{customer.state}
      </LabeledValue>
      <LabeledValue label={cardTexts.segment}>{customer.segment}</LabeledValue>
      <LabeledValue label={fieldLabels.status}>
        {statusLabels[customer.status]}
      </LabeledValue>
      {showSeller ? (
        <LabeledValue label={fieldLabels.seller}>
          {customer.seller?.name ?? commonTexts.noSeller}
          {/* Without an account, the ERP name is the only clue to the seller. */}
          {!customer.seller && customer.erpSellerName ? (
            <p className="text-sm">
              {cardTexts.erpSeller} {customer.erpSellerName}
            </p>
          ) : null}
        </LabeledValue>
      ) : null}
    </dl>
  );
}
