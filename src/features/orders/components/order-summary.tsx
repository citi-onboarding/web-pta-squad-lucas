import { MetricGroup } from "@/shared/components/metric-group";
import type { Metric } from "@/shared/components/metric-group";

import { formatCents } from "../lib/format";
import { formatDateTime } from "../lib/format-date-time";
import { detailTexts, listTexts } from "../lib/tracked-order-texts";
import type { TrackedOrder } from "../types/tracked-order";

export function OrderSummary({ order }: { order: TrackedOrder }) {
  // The total returned is the ERP's once the order is accepted, so it can
  // differ from the one saved in the portal.
  const totalsDiffer = order.reviewedTotalCents !== order.totalCents;
  const [day = "", time = ""] = formatDateTime(order.createdAt).split(" ");

  const metrics: Metric[] = [
    {
      label: detailTexts.createdAt,
      icon: "calendar",
      value: day,
      detail: `às ${time}`,
    },
    {
      label: detailTexts.erpNumber,
      icon: "database",
      value: order.erpOrderNumber === null ? "—" : String(order.erpOrderNumber),
      ...(order.erpOrderNumber === null
        ? { detail: listTexts.noErpNumber }
        : {}),
    },
    {
      label: detailTexts.total,
      icon: "wallet",
      value: formatCents(order.totalCents),
      ...(totalsDiffer
        ? {
            detail: `${detailTexts.savedTotal}: ${formatCents(order.reviewedTotalCents)}`,
          }
        : {}),
    },
  ];

  return (
    <section>
      <h2 className="sr-only">{detailTexts.summary}</h2>
      <MetricGroup className="mt-0" metrics={metrics} />
      {totalsDiffer ? (
        <p className="text-text-secondary mt-2 text-sm">
          {detailTexts.totalsDiffer}
        </p>
      ) : null}
    </section>
  );
}
