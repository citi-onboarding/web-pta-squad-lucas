import { formatDateTime } from "../lib/format-date-time";
import { historyReasonText } from "../lib/history-reasons";
import { orderStatusLabels } from "../lib/order-status-labels";
import { detailTexts, responsible } from "../lib/tracked-order-texts";
import type { TrackedOrder } from "../types/tracked-order";
import { card, muted, sectionTitle } from "./styles";

type HistoryEntry = TrackedOrder["history"][number];

function HistoryItem({ entry }: { entry: HistoryEntry }) {
  const reason = historyReasonText(entry.reason);

  return (
    <li className={card}>
      <p className="font-semibold">{orderStatusLabels[entry.nextStatus]}</p>
      <p className={muted}>{formatDateTime(entry.occurredAt)}</p>
      <p>{responsible(entry.actor.name)}</p>
      {reason ? <p>{reason}</p> : null}
    </li>
  );
}

export function OrderHistory({ history }: { history: HistoryEntry[] }) {
  return (
    <section className="mt-6">
      <h2 className={sectionTitle}>{detailTexts.history}</h2>
      {history.length === 0 ? (
        <p>{detailTexts.noHistory}</p>
      ) : (
        // The server's order, oldest first. Entries have no ID and the list is
        // only replaced as a whole, so the position is a stable key.
        <ol className="flex flex-col gap-2">
          {history.map((entry, position) => (
            <HistoryItem entry={entry} key={position} />
          ))}
        </ol>
      )}
    </section>
  );
}
