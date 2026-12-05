import { Link } from "react-router-dom";

import { formatCnpj } from "../lib/format-cnpj";
import { statusLabels } from "../lib/status-labels";
import type { CustomerSummary } from "../types/customer";

type CustomerResultsProps = {
  customers: CustomerSummary[];
  showSeller: boolean;
};

export function CustomerResults({
  customers,
  showSeller,
}: CustomerResultsProps) {
  const headers = ["Cliente", "Código", "CNPJ", "Cidade/UF", "Situação"];

  if (showSeller) {
    headers.push("Vendedor");
  }

  return (
    // Scrolls by itself on narrow screens, reachable by keyboard.
    <div
      aria-label="Resultados da busca"
      className="mt-3 overflow-x-auto rounded-xl border border-[#d6dce7] bg-white"
      role="region"
      tabIndex={0}
    >
      <table className="w-full text-left text-sm">
        <thead>
          <tr>
            {headers.map((header) => (
              <th className="px-3 py-2 font-semibold" key={header} scope="col">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {customers.map((customer) => (
            <tr className="border-t border-[#d6dce7]" key={customer.id}>
              <td className="px-3 py-2">
                <Link
                  className="font-medium underline"
                  to={`/clientes/${customer.id}`}
                >
                  {customer.name}
                </Link>
              </td>
              <td className="px-3 py-2">{customer.erpId}</td>
              <td className="px-3 py-2 whitespace-nowrap">
                {formatCnpj(customer.cnpj)}
              </td>
              <td className="px-3 py-2">
                {customer.city}/{customer.state}
              </td>
              <td className="px-3 py-2">{statusLabels[customer.status]}</td>
              {showSeller ? (
                <td className="px-3 py-2">
                  {customer.seller?.name ?? "Sem vendedor"}
                </td>
              ) : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
