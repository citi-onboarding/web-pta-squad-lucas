import { formatCents } from "../lib/format";
import { formatDateTime } from "../lib/format-date-time";
import { detailTexts, listTexts } from "../lib/tracked-order-texts";
import type { TrackedOrder } from "../types/tracked-order";
import { card, muted } from "./styles";

// The label and its value share one wrapper.
function SummaryEntry({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className={muted}>{label}</dt>
      <dd className="font-semibold">{value}</dd>
    </div>
  );
}

export function OrderSummary({ order }: { order: TrackedOrder }) {
  // The total returned is the ERP's once the order is accepted, so it can
  // differ from the one saved in the portal.
  const totalsDiffer = order.reviewedTotalCents !== order.totalCents;

  return (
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
  );
}
