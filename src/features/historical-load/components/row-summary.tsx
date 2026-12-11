import { rowSummaryFor } from "../lib/row-summary";

// A compact summary of the row; nothing when the file is unknown or none of
// its fields has a value.
export function RowSummary({
  sourceFile,
  row,
}: {
  sourceFile: string;
  row: Record<string, string | null>;
}) {
  const fields = rowSummaryFor(sourceFile, row);

  if (fields.length === 0) {
    return null;
  }

  return (
    <dl className="bg-surface-table-head mt-4 grid grid-cols-2 gap-x-6 gap-y-2 rounded-lg px-4 py-3">
      {fields.map(({ label, value }) => (
        <div className="min-w-0" key={label}>
          <dt className="text-text-secondary text-xs">{label}</dt>
          <dd className="text-brand-navy mt-0.5 font-semibold break-words">
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
