import { Link, useLocation } from "react-router-dom";

import { formatCnpj } from "../lib/format-cnpj";
import type { SearchLinkState } from "../lib/search-link-state";
import {
  commonTexts,
  fieldLabels,
  searchTexts,
  statusLabels,
} from "../lib/texts";
import type { CustomerSummary } from "../types/customer";
import { ScrollableTable, tableCell, tableRow } from "./scrollable-table";

type CustomerResultsProps = {
  customers: CustomerSummary[];
  showSeller: boolean;
};

export function CustomerResults({
  customers,
  showSeller,
}: CustomerResultsProps) {
  const linkState: SearchLinkState = { search: useLocation().search };
  const { seller, ...sharedTitles } = fieldLabels;
  const headers = [
    ...Object.values(sharedTitles),
    ...(showSeller ? [seller] : []),
  ];

  return (
    <ScrollableTable headers={headers} label={searchTexts.resultsRegion}>
      {customers.map((customer) => (
        <tr className={tableRow} key={customer.id}>
          <td className={tableCell}>
            <Link
              className="font-medium underline"
              state={linkState}
              to={`/clientes/${customer.id}`}
            >
              {customer.name}
            </Link>
          </td>
          <td className={tableCell}>{customer.erpId}</td>
          <td className={`${tableCell} whitespace-nowrap`}>
            {formatCnpj(customer.cnpj)}
          </td>
          <td className={tableCell}>
            {customer.city}/{customer.state}
          </td>
          <td className={tableCell}>{statusLabels[customer.status]}</td>
          {showSeller ? (
            <td className={tableCell}>
              {customer.seller?.name ?? commonTexts.noSeller}
            </td>
          ) : null}
        </tr>
      ))}
    </ScrollableTable>
  );
}
