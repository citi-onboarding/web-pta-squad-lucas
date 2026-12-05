import { Link, useLocation } from "react-router-dom";

import { formatCnpj } from "../lib/format-cnpj";
import { columnTitles, searchTexts, statusLabels } from "../lib/texts";
import type { CustomerSummary } from "../types/customer";

const cell = "px-3 py-2";

type CustomerResultsProps = {
  customers: CustomerSummary[];
  showSeller: boolean;
};

export function CustomerResults({
  customers,
  showSeller,
}: CustomerResultsProps) {
  const location = useLocation();
  const { seller, ...sharedTitles } = columnTitles;
  const headers = [
    ...Object.values(sharedTitles),
    ...(showSeller ? [seller] : []),
  ];

  return (
    // Scrolls by itself on narrow screens, reachable by keyboard.
    <div
      aria-label={searchTexts.resultsRegion}
      className="mt-3 overflow-x-auto rounded-xl border border-[#d6dce7] bg-white"
      role="region"
      tabIndex={0}
    >
      <table className="w-full text-left text-sm">
        <thead>
          <tr>
            {headers.map((header) => (
              <th className={`${cell} font-semibold`} key={header} scope="col">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {customers.map((customer) => (
            <tr className="border-t border-[#d6dce7]" key={customer.id}>
              <td className={cell}>
                <Link
                  className="font-medium underline"
                  // Lets the card offer the way back to this search.
                  state={{ search: location.search }}
                  to={`/clientes/${customer.id}`}
                >
                  {customer.name}
                </Link>
              </td>
              <td className={cell}>{customer.erpId}</td>
              <td className={`${cell} whitespace-nowrap`}>
                {formatCnpj(customer.cnpj)}
              </td>
              <td className={cell}>
                {customer.city}/{customer.state}
              </td>
              <td className={cell}>{statusLabels[customer.status]}</td>
              {showSeller ? (
                <td className={cell}>
                  {customer.seller?.name ?? searchTexts.noSeller}
                </td>
              ) : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
