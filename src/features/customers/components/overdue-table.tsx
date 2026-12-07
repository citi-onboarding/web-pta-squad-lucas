import { SectionHeader } from "@/shared/components/section-header";
import { formatCents } from "@/shared/lib/format-cents";

import { formatDueDate } from "../lib/format-due-date";
import { cardTexts, daysMessage, overdueColumnTitles } from "../lib/texts";
import type { CustomerCard } from "../types/customer";

const cell = "px-4 py-3 whitespace-nowrap tabular-nums";
const head = "px-4 py-2.5 font-medium";
// Valor, in `overdueColumnTitles`.
const amountColumn = 3;

type OverdueTableProps = {
  receivables: CustomerCard["overdueReceivables"];
  // The total the server computed for the credit, not a sum made here.
  overdueCents: number;
};

export function OverdueTable({ receivables, overdueCents }: OverdueTableProps) {
  return (
    <section
      aria-labelledby="overdue-title"
      className="border-border-default bg-surface-card min-w-0 overflow-hidden rounded-lg border"
    >
      <SectionHeader
        aside={
          receivables.length > 0
            ? cardTexts.overdueCount(receivables.length)
            : undefined
        }
        icon="calendarClock"
        title={cardTexts.overdueTitle}
        titleId="overdue-title"
      />
      {receivables.length === 0 ? (
        <p className="text-text-muted px-4 py-6 text-sm">
          {cardTexts.nothingOverdue}
        </p>
      ) : (
        // On narrow screens the table scrolls here instead of widening the
        // page. The region takes focus so that the keyboard can scroll it.
        <div
          aria-label={cardTexts.overdueRegion}
          className="focus-visible:outline-brand-navy relative overflow-x-auto focus-visible:outline-2 focus-visible:-outline-offset-2"
          role="region"
          tabIndex={0}
        >
          <table className="w-full min-w-lg text-left text-sm">
            <thead className="border-border-default bg-surface-table-head text-text-secondary border-b text-xs">
              <tr>
                {overdueColumnTitles.map((title, index) => (
                  <th
                    className={`${head} ${index === amountColumn ? "text-right" : ""}`}
                    key={title}
                    scope="col"
                  >
                    {title}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {receivables.map((receivable) => (
                <tr
                  className="border-border-default hover:bg-surface-hover text-text-primary border-b transition-colors motion-reduce:transition-none"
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
                    <span className="inline-flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="bg-danger h-1.5 w-1.5 shrink-0 rounded-full"
                      />
                      {daysMessage(receivable.daysOverdue)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-surface-table-head text-text-primary font-semibold">
                <th className={`${cell} text-sm`} colSpan={3} scope="row">
                  {cardTexts.overdueTotal}
                </th>
                <td className={`${cell} text-danger text-right`}>
                  {formatCents(overdueCents)}
                </td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </section>
  );
}
