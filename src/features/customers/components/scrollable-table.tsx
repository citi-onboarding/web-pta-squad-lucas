import type { ReactNode } from "react";

export const tableCell = "px-4 py-3";
export const tableRow = "border-t border-line-soft";

type ScrollableTableProps = {
  // Names the scrolling region for screen readers.
  label: string;
  headers: string[];
  // Indexes of the columns aligned to the end, such as amounts.
  endAligned?: readonly number[];
  // The body rows.
  children: ReactNode;
};

export function ScrollableTable({
  label,
  headers,
  endAligned = [],
  children,
}: ScrollableTableProps) {
  return (
    // On narrow screens the table scrolls here instead of widening the page.
    // The region takes focus so that the keyboard can scroll it.
    <div
      aria-label={label}
      className="rounded-card border-line focus-visible:outline-brand-navy overflow-x-auto border bg-white focus-visible:outline-2 focus-visible:outline-offset-2"
      role="region"
      tabIndex={0}
    >
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="bg-table-head">
            {headers.map((header, index) => (
              <th
                className={`${tableCell} text-muted text-[13px] font-semibold ${endAligned.includes(index) ? "text-right" : ""}`}
                key={header}
                scope="col"
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
