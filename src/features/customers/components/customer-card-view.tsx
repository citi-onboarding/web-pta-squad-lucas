import type { CustomerCard } from "../types/customer";
import { CreditBlock } from "./credit-block";
import { CustomerHeader } from "./customer-header";
import { ErpRefreshBar } from "./erp-refresh-bar";
import type { RefreshState } from "./erp-refresh-bar";
import { IdentityBlock } from "./identity-block";
import { OverdueTable } from "./overdue-table";
import { RiskBlock } from "./risk-block";

type CustomerCardViewProps = {
  customer: CustomerCard;
  showSeller: boolean;
  refresh: RefreshState;
};

export function CustomerCardView({
  customer,
  showSeller,
  refresh,
}: CustomerCardViewProps) {
  return (
    <>
      <CustomerHeader customer={customer} />
      <ErpRefreshBar
        erpRefreshedAt={customer.erpRefreshedAt}
        refresh={refresh}
      />
      <CreditBlock credit={customer.credit} />
      <IdentityBlock customer={customer} showSeller={showSeller} />
      {/* Side by side on wide screens: the overdue titles take about 65%. */}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)]">
        <OverdueTable
          overdueCents={customer.credit.overdueCents}
          receivables={customer.overdueReceivables}
        />
        <RiskBlock risk={customer.risk} />
      </div>
    </>
  );
}
