import { formatCents, formatQuantity, shortId } from "../lib/format";
import { formatDateTime } from "../lib/format-date-time";
import { historyReasonText } from "../lib/history-reasons";
import { orderStatusLabels } from "../lib/order-status-labels";
import {
  customerCode,
  detailTexts,
  itemColumnTitles,
  listTexts,
  orderTitle,
  responsible,
} from "../lib/tracked-order-texts";
import type { TrackedOrder } from "../types/tracked-order";
import { OrderStatusChip } from "./order-status-chip";
import { card, muted } from "./styles";

const sectionTitle = "mb-2 text-lg font-semibold";

function SummaryEntry({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className={muted}>{label}</dt>
      <dd className="font-semibold">{value}</dd>
    </div>
  );
}

// A loaded order. It is read only: nothing here edits or sends.
export function OrderDetail({ order }: { order: TrackedOrder }) {
  // The total returned is the ERP's once the order is accepted.
  const totalsDiffer = order.reviewedTotalCents !== order.totalCents;

  return (
    <>
      <header className="bg-foreground text-background mt-4 rounded-md px-4 py-5">
        <h1 className="text-2xl font-semibold">
          {orderTitle(shortId(order.id))}
        </h1>
        <p className="mt-1 font-medium break-words">{order.customer.name}</p>
        <p className="text-sm">{customerCode(order.customer.erpId)}</p>
        {/* The chip's tones are made for the page background. */}
        <p className="mt-2">
          <span className="bg-background inline-block rounded-full">
            <OrderStatusChip status={order.status} />
          </span>
        </p>
      </header>

      <section className={`${card} mt-4`}>
        <h2 className="sr-only">{detailTexts.summary}</h2>
        <dl className="grid gap-3 sm:grid-cols-2">
          <SummaryEntry
            label={detailTexts.createdAt}
            value={formatDateTime(order.createdAt)}
          />
          <SummaryEntry
            label={detailTexts.erpNumber}
            value={
              order.erpOrderNumber === null
                ? listTexts.noErpNumber
                : String(order.erpOrderNumber)
            }
          />
          <SummaryEntry
            label={detailTexts.total}
            value={formatCents(order.totalCents)}
          />
          {totalsDiffer ? (
            <SummaryEntry
              label={detailTexts.savedTotal}
              value={formatCents(order.reviewedTotalCents)}
            />
          ) : null}
        </dl>
        {totalsDiffer ? (
          <p className={`${muted} mt-3`}>{detailTexts.totalsDiffer}</p>
        ) : null}
      </section>

      <section className="mt-6">
        <h2 className={sectionTitle}>{detailTexts.items}</h2>
        <table className="w-full text-left text-sm">
          <thead className="border-b border-zinc-300 dark:border-zinc-700">
            <tr>
              {itemColumnTitles.map((column) => (
                <th className="px-2 py-2" key={column} scope="col">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {order.items.map((item) => (
              <tr
                className="border-b border-zinc-200 dark:border-zinc-800"
                key={item.id}
              >
                <td className="px-2 py-2">{item.product.erpId}</td>
                <td className="px-2 py-2">{item.product.description}</td>
                <td className="px-2 py-2">
                  {formatQuantity(item.quantity, item.product.unit)}
                </td>
                <td className="px-2 py-2">
                  {formatCents(item.unitPriceCents)}
                </td>
                <td className="px-2 py-2">{formatCents(item.subtotalCents)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="mt-6">
        <h2 className={sectionTitle}>{detailTexts.history}</h2>
        {order.history.length === 0 ? (
          <p>{detailTexts.noHistory}</p>
        ) : (
          // The server's order, oldest first.
          <ol className="flex flex-col gap-2">
            {order.history.map((entry, index) => {
              const reason = historyReasonText(entry.reason);

              return (
                <li className={card} key={index}>
                  <p className="font-semibold">
                    {orderStatusLabels[entry.nextStatus]}
                  </p>
                  <p className={muted}>{formatDateTime(entry.occurredAt)}</p>
                  <p>{responsible(entry.actor.name)}</p>
                  {reason ? <p>{reason}</p> : null}
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </>
  );
}
