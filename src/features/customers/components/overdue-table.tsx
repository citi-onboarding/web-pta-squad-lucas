import { formatCents } from "@/shared/lib/format-cents";

import { formatDueDate } from "../lib/format-due-date";
import { cardTexts, daysMessage, overdueColumnTitles } from "../lib/texts";
import type { CustomerCard } from "../types/customer";
import { CardSection } from "./card-section";
import { cardSurface } from "./card-surface";
import { ScrollableTable, tableCell, tableRow } from "./scrollable-table";

const cell = `${tableCell} whitespace-nowrap tabular-nums`;
// Valor, in `overdueColumnTitles`.
const amountColumn = 3;

type OverdueTableProps = {
  receivables: CustomerCard["overdueReceivables"];
};

export function OverdueTable({ receivables }: OverdueTableProps) {
  return (
    <CardSection title={cardTexts.overdueTitle}>
      {receivables.length === 0 ? (
        <p className={`${cardSurface} text-muted px-6 py-5`}>
          {cardTexts.nothingOverdue}
        </p>
      ) : (
        <ScrollableTable
          endAligned={[amountColumn]}
          headers={overdueColumnTitles}
          label={cardTexts.overdueRegion}
        >
          {receivables.map((receivable) => (
            <tr
              className={tableRow}
              // One receivable number can have several installments.
              key={`${receivable.erpId}-${receivable.installment}`}
            >
              <td className={cell}>{receivable.erpId}</td>
              <td className={cell}>{receivable.installment}</td>
              <td className={cell}>{formatDueDate(receivable.dueDate)}</td>
              <td className={`${cell} text-right font-semibold`}>
                {formatCents(receivable.amountCents)}
              </td>
              <td className={cell}>
                <span className="bg-danger-soft text-danger inline-block rounded-full px-2.5 py-1 text-[13px] font-semibold">
                  {daysMessage(receivable.daysOverdue)}
                </span>
              </td>
            </tr>
          ))}
        </ScrollableTable>
      )}
    </CardSection>
  );
}
