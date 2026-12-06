import { formatCents, formatQuantity } from "../lib/format";
import { detailTexts, itemColumnTitles } from "../lib/tracked-order-texts";
import type { TrackedOrder } from "../types/tracked-order";
import { sectionTitle } from "./styles";

const cell = "px-2 py-2";

// The items in the server's order, with the amounts it returned.
export function OrderItemsTable({ items }: { items: TrackedOrder["items"] }) {
  return (
    <section className="mt-6">
      <h2 className={sectionTitle}>{detailTexts.items}</h2>
      <table className="w-full text-left text-sm">
        <thead className="border-b border-zinc-300 dark:border-zinc-700">
          <tr>
            {itemColumnTitles.map((column) => (
              <th className={cell} key={column} scope="col">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr
              className="border-b border-zinc-200 dark:border-zinc-800"
              key={item.id}
            >
              <td className={cell}>{item.product.erpId}</td>
              <td className={cell}>{item.product.description}</td>
              <td className={cell}>
                {formatQuantity(item.quantity, item.product.unit)}
              </td>
              <td className={cell}>{formatCents(item.unitPriceCents)}</td>
              <td className={cell}>{formatCents(item.subtotalCents)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
