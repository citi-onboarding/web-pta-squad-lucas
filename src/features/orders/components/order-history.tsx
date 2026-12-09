import { useId } from "react";

import { SectionHeader } from "@/shared/components/section-header";

import { formatDateTime } from "../lib/format-date-time";
import { historyReasonText } from "../lib/history-reasons";
import { orderStatusLabels } from "../lib/order-status-labels";
import { detailTexts, responsible } from "../lib/tracked-order-texts";
import type { TrackedOrder } from "../types/tracked-order";
import { panel } from "./styles";

type HistoryEntry = TrackedOrder["history"][number];

function HistoryItem({ entry, last }: { entry: HistoryEntry; last: boolean }) {
  const reason = historyReasonText(entry.reason);

  return (
    <li className="relative pb-5 pl-6 last:pb-0">
      {/* The line joins this entry to the next one. */}
      {last ? null : (
        <span
          aria-hidden="true"
          className="bg-border-default absolute top-3 bottom-0 left-[3px] w-px"
        />
      )}
      <span
        aria-hidden="true"
        className={`absolute top-1.5 left-0 h-[7px] w-[7px] rounded-full ${
          last ? "bg-brand-amber" : "bg-brand-navy dark:bg-text-secondary"
        }`}
      />
      <p className="text-text-primary text-sm font-semibold">
        {orderStatusLabels[entry.nextStatus]}
      </p>
      <p className="text-text-secondary mt-0.5 text-xs tabular-nums">
        {formatDateTime(entry.occurredAt)}
      </p>
      <p className="text-text-secondary text-xs">
        {responsible(entry.actor.name)}
      </p>
      {reason ? <p className="text-text-muted mt-1 text-xs">{reason}</p> : null}
    </li>
  );
}

export function OrderHistory({ history }: { history: HistoryEntry[] }) {
  const titleId = useId();

  return (
    <section aria-labelledby={titleId} className={panel}>
      <SectionHeader
        icon="clock"
        title={detailTexts.history}
        titleId={titleId}
      />
      <div className="px-4 py-4">
        {history.length === 0 ? (
          <p className="text-text-muted text-sm">{detailTexts.noHistory}</p>
        ) : (
          // The server's order, oldest first. Entries have no ID and the list
          // is only replaced as a whole, so the position is a stable key.
          <ol>
            {history.map((entry, position) => (
              <HistoryItem
                entry={entry}
                key={position}
                last={position === history.length - 1}
              />
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
