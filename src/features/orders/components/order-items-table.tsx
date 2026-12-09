import { useId } from "react";

import { SectionHeader } from "@/shared/components/section-header";

import { formatCents, formatQuantity } from "../lib/format";
import { detailTexts, itemColumnTitles } from "../lib/tracked-order-texts";
import type { TrackedOrder } from "../types/tracked-order";
import { cell, head, panel } from "./styles";

// Columns after the description hold numbers, aligned to the right.
const numeric = new Set<string>(["Quantidade", "Preço unitário", "Subtotal"]);

// The items in the server's order, with the amounts it returned.
export function OrderItemsTable({
  items,
  totalCents,
  reviewedTotalCents,
}: {
  items: TrackedOrder["items"];
  totalCents: number;
  reviewedTotalCents: number;
}) {
  // The items carry the portal's prices, so their footer is the total saved in
  // the portal; it is named apart when the ERP accepted a different one.
  const totalsDiffer = reviewedTotalCents !== totalCents;
  const titleId = useId();

  return (
    <section aria-labelledby={titleId} className={panel}>
      <SectionHeader
        aside={items.length === 1 ? "1 item" : `${items.length} itens`}
        icon="package"
        title={detailTexts.items}
        titleId={titleId}
      />
      {/* On a phone only this box scrolls sideways, never the page. */}
      <div
        aria-label={detailTexts.itemsRegion}
        className="focus-visible:outline-focus relative overflow-x-auto focus-visible:outline-2 focus-visible:-outline-offset-2"
        role="region"
        tabIndex={0}
      >
        <table className="w-full min-w-xl text-left text-sm">
          <thead className="border-border-default bg-surface-table-head text-text-secondary border-b text-xs">
            <tr>
              {itemColumnTitles.map((column) => (
                <th
                  className={numeric.has(column) ? `${head} text-right` : head}
                  key={column}
                  scope="col"
                >
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="text-text-primary">
            {items.map((item) => (
              <tr className="border-border-default border-b" key={item.id}>
                <td className={`${cell} text-text-secondary font-mono text-xs`}>
                  {item.product.erpId}
                </td>
                <td className={`${cell} font-medium`}>
                  {item.product.description}
                </td>
                <td
                  className={`${cell} text-right whitespace-nowrap tabular-nums`}
                >
                  {formatQuantity(item.quantity, item.product.unit)}
                </td>
                <td
                  className={`${cell} text-right whitespace-nowrap tabular-nums`}
                >
                  {formatCents(item.unitPriceCents)}
                </td>
                <td
                  className={`${cell} text-right font-medium whitespace-nowrap tabular-nums`}
                >
                  {formatCents(item.subtotalCents)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="bg-surface-table-head">
              <th
                className={`${cell} text-text-secondary text-right font-medium`}
                colSpan={4}
                scope="row"
              >
                {totalsDiffer ? detailTexts.savedTotal : detailTexts.total}
              </th>
              <td
                className={`${cell} text-brand-navy text-right font-semibold whitespace-nowrap tabular-nums`}
              >
                {formatCents(reviewedTotalCents)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}
