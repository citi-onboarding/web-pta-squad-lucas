import type { CustomerCard } from "../types/customer";
import { CreditBlock } from "./credit-block";
import { CustomerHeader } from "./customer-header";
import { IdentityBlock } from "./identity-block";
import { NewOrderReason } from "./new-order-action";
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
      <CustomerHeader customer={customer} />
      <NewOrderReason customer={customer} />
      <CreditBlock credit={customer.credit} />
      <IdentityBlock customer={customer} showSeller={showSeller} />
      <OverdueTable receivables={customer.overdueReceivables} />
      <RiskBlock risk={customer.risk} />
    </>
  );
}
