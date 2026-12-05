import { formatCnpj } from "../lib/format-cnpj";
import { cardTexts, columnTitles, statusLabels } from "../lib/texts";
import type { CustomerCard } from "../types/customer";
import { CreditBlock } from "./credit-block";
import { NewOrderAction } from "./new-order-action";
import { OverdueTable } from "./overdue-table";

type CustomerCardViewProps = {
  customer: CustomerCard;
  showSeller: boolean;
};

export function CustomerCardView({
  customer,
  showSeller,
}: CustomerCardViewProps) {
  const identity = [
    [columnTitles.code, customer.erpId],
    [columnTitles.cnpj, formatCnpj(customer.cnpj)],
    [columnTitles.city, `${customer.city}/${customer.state}`],
    [cardTexts.segment, customer.segment],
    [columnTitles.status, statusLabels[customer.status]],
  ];

  return (
    <>
      <h1 className="mt-3 text-2xl font-semibold break-words">
        {customer.name}
      </h1>
      <dl className="mt-3 grid gap-3 sm:grid-cols-2">
        {identity.map(([label, value]) => (
          <div key={label}>
            <dt className="text-sm">{label}</dt>
            <dd className="font-medium break-words">{value}</dd>
          </div>
        ))}
        {showSeller ? (
          <div>
            <dt className="text-sm">{columnTitles.seller}</dt>
            <dd className="font-medium break-words">
              {customer.seller?.name ?? cardTexts.noSeller}
              {!customer.seller && customer.erpSellerName ? (
                <p className="text-sm">
                  {cardTexts.erpSeller} {customer.erpSellerName}
                </p>
              ) : null}
            </dd>
          </div>
        ) : null}
      </dl>
      <NewOrderAction customer={customer} />
      <CreditBlock credit={customer.credit} />
      <OverdueTable receivables={customer.overdueReceivables} />
      {/* Reserved for the churn risk band (F27). */}
      <section className="mt-6">
        <h2 className="text-lg font-semibold">{cardTexts.risk}</h2>
        <p className="mt-2">{cardTexts.riskUnavailable}</p>
      </section>
    </>
  );
}
