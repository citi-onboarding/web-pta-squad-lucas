import type { CustomerCard } from "../types/customer";
import { CreditBlock } from "./credit-block";
import { IdentityBlock } from "./identity-block";
import { NewOrderAction } from "./new-order-action";
import { OverdueTable } from "./overdue-table";
import { RiskBlock } from "./risk-block";

type CustomerCardViewProps = {
  customer: CustomerCard;
  showSeller: boolean;
};

export function CustomerCardView({
  customer,
  showSeller,
}: CustomerCardViewProps) {
  return (
    <>
      <h1 className="mt-3 text-2xl font-semibold break-words">
        {customer.name}
      </h1>
      <IdentityBlock customer={customer} showSeller={showSeller} />
      <NewOrderAction customer={customer} />
      <CreditBlock credit={customer.credit} />
      <OverdueTable receivables={customer.overdueReceivables} />
      <RiskBlock />
    </>
  );
}
