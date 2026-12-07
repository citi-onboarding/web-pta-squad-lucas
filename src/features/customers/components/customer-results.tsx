import { Link, useLocation, useNavigate } from "react-router-dom";

import { formatCnpj } from "../lib/format-cnpj";
import type { SearchLinkState } from "../lib/search-link-state";
import {
  commonTexts,
  fieldLabels,
  searchTexts,
  statusLabels,
} from "../lib/texts";
import type { CustomerStatus, CustomerSummary } from "../types/customer";

type CustomerResultsProps = {
  customers: CustomerSummary[];
  showSeller: boolean;
};

// The dot repeats what the text beside it says. It is the registration
// status only, not credit or churn risk.
const statusDots: Record<CustomerStatus, string> = {
  ACTIVE: "bg-success",
  BLOCKED: "bg-danger",
  INACTIVE: "bg-text-muted",
  PROSPECT: "bg-brand-amber",
};

const cell = "px-4 py-3 align-middle";
const head = "px-4 py-2.5 font-medium";

export function CustomerResults({
  customers,
  showSeller,
}: CustomerResultsProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const linkState: SearchLinkState = { search: location.search };

  return (
    <div
      aria-label={searchTexts.resultsRegion}
      className="focus-visible:outline-brand-navy animate-results-in relative overflow-x-auto focus-visible:outline-2 focus-visible:-outline-offset-2 motion-reduce:animate-none"
      role="region"
      tabIndex={0}
    >
      <table className="w-full min-w-3xl text-left text-sm">
        <thead className="border-border-default bg-surface-table-head text-text-secondary border-b text-xs">
          <tr>
            <th className={head} scope="col">
              {fieldLabels.name}
            </th>
            <th className={head} scope="col">
              {fieldLabels.cnpj}
            </th>
            <th className={head} scope="col">
              {fieldLabels.city}
            </th>
            <th className={head} scope="col">
              {fieldLabels.status}
            </th>
            {showSeller ? (
              <th className={head} scope="col">
                {fieldLabels.seller}
              </th>
            ) : null}
            <th className="w-10" scope="col">
              <span className="sr-only">Abrir cliente</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {customers.map((customer) => {
            const to = `/clientes/${customer.id}`;

            return (
              <tr
                className="border-border-default hover:bg-surface-hover group text-text-primary cursor-pointer border-b transition-colors last:border-b-0 motion-reduce:transition-none"
                key={customer.id}
                // The link in the first cell is what the keyboard and screen
                // readers use; the row only widens the click target.
                onClick={(event) => {
                  if (!(event.target as HTMLElement).closest("a")) {
                    void navigate(to, { state: linkState });
                  }
                }}
              >
                <td className={cell}>
                  <Link
                    className="focus-visible:outline-brand-navy block rounded font-medium focus-visible:outline-2 focus-visible:outline-offset-2"
                    state={linkState}
                    to={to}
                  >
                    {customer.name}
                  </Link>
                  <span className="text-text-secondary block font-mono text-xs tabular-nums">
                    <span className="sr-only">{fieldLabels.code}: </span>
                    {customer.erpId}
                  </span>
                </td>
                <td className={`${cell} whitespace-nowrap tabular-nums`}>
                  {formatCnpj(customer.cnpj)}
                </td>
                <td className={cell}>
                  {customer.city}/{customer.state}
                </td>
                <td className={cell}>
                  <span className="inline-flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className={`h-1.5 w-1.5 shrink-0 rounded-full ${statusDots[customer.status]}`}
                    />
                    {statusLabels[customer.status]}
                  </span>
                </td>
                {showSeller ? (
                  <td className={cell}>
                    {customer.seller?.name ?? commonTexts.noSeller}
                  </td>
                ) : null}
                <td className="pr-3 text-right">
                  <svg
                    aria-hidden="true"
                    className="text-text-muted group-hover:text-brand-navy inline h-4 w-4 transition-[transform,color] group-hover:translate-x-0.5 motion-reduce:transition-none"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.75"
                    viewBox="0 0 24 24"
                  >
                    <path d="m9 6 6 6-6 6" />
                  </svg>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
