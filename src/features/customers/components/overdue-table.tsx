import { formatCents } from "../lib/format-cents";
import { formatDueDate } from "../lib/format-due-date";
import { cardTexts, daysMessage, overdueColumnTitles } from "../lib/texts";
import type { CustomerCard } from "../types/customer";

const cell = "px-3 py-2 whitespace-nowrap";

type OverdueTableProps = {
  receivables: CustomerCard["overdueReceivables"];
};

export function OverdueTable({ receivables }: OverdueTableProps) {
  return (
    <section className="mt-6">
      <h2 className="text-lg font-semibold">{cardTexts.overdueTitle}</h2>
      {receivables.length === 0 ? (
        <p className="mt-2">{cardTexts.nothingOverdue}</p>
      ) : (
        // Scrolls by itself on narrow screens, reachable by keyboard.
        <div
          aria-label={cardTexts.overdueRegion}
          className="mt-2 overflow-x-auto rounded-xl border border-[#d6dce7] bg-white"
          role="region"
          tabIndex={0}
        >
          <table className="w-full text-left text-sm">
            <thead>
              <tr>
                {overdueColumnTitles.map((title) => (
                  <th
                    className={`${cell} font-semibold`}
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
                  className="border-t border-[#d6dce7]"
                  key={`${receivable.erpId}-${receivable.installment}`}
                >
                  <td className={cell}>{receivable.erpId}</td>
                  <td className={cell}>{receivable.installment}</td>
                  <td className={cell}>{formatDueDate(receivable.dueDate)}</td>
                  <td className={cell}>
                    {formatCents(receivable.amountCents)}
                  </td>
                  <td className={cell}>
                    {daysMessage(receivable.daysOverdue)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
