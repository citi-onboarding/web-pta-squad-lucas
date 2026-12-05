import type { ReactNode } from "react";

export const tableCell = "px-3 py-2";
export const tableRow = "border-t border-[#d6dce7]";

type ScrollableTableProps = {
  // Names the scrolling region for screen readers.
  label: string;
  headers: string[];
  // The body rows.
  children: ReactNode;
};

export function ScrollableTable({
  label,
  headers,
  children,
}: ScrollableTableProps) {
  return (
    // On narrow screens the table scrolls here instead of widening the page.
    // The region takes focus so that the keyboard can scroll it.
    <div
      aria-label={label}
      className="mt-3 overflow-x-auto rounded-xl border border-[#d6dce7] bg-white"
      role="region"
      tabIndex={0}
    >
      <table className="w-full text-left text-sm">
        <thead>
          <tr>
            {headers.map((header) => (
              <th
                className={`${tableCell} font-semibold`}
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
