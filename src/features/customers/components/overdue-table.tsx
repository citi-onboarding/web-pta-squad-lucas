import { formatCents } from "../lib/format-cents";
import { formatDueDate } from "../lib/format-due-date";
import { cardTexts, daysMessage, overdueColumnTitles } from "../lib/texts";
import type { CustomerCard } from "../types/customer";
import { CardSection } from "./card-section";
import { ScrollableTable, tableCell, tableRow } from "./scrollable-table";

const cell = `${tableCell} whitespace-nowrap`;

type OverdueTableProps = {
  receivables: CustomerCard["overdueReceivables"];
};

export function OverdueTable({ receivables }: OverdueTableProps) {
  return (
    <CardSection title={cardTexts.overdueTitle}>
      {receivables.length === 0 ? (
        <p className="mt-2">{cardTexts.nothingOverdue}</p>
      ) : (
        <ScrollableTable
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
              <td className={cell}>{formatCents(receivable.amountCents)}</td>
              <td className={cell}>{daysMessage(receivable.daysOverdue)}</td>
            </tr>
          ))}
        </ScrollableTable>
      )}
    </CardSection>
  );
}
