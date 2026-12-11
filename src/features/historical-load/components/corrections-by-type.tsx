import { useId } from "react";

import { formatCount, formatCountWithNoun } from "../lib/format-count";
import { labelFor } from "../lib/load-labels";
import type { LoadFile } from "../types/load-report";

export function CorrectionsByType({
  correctedCount,
  corrections,
}: {
  correctedCount: number;
  corrections: LoadFile["correctionsByType"];
}) {
  const titleId = useId();

  return (
    <section
      aria-labelledby={titleId}
      className="border-border-default overflow-hidden rounded-lg border"
    >
      <div className="bg-surface-table-head border-border-default flex flex-wrap items-baseline justify-between gap-x-4 border-b px-4 py-2.5">
        <h3 className="text-brand-navy text-sm font-semibold" id={titleId}>
          Correções por tipo
        </h3>
        <p className="text-text-secondary text-xs">
          {formatCountWithNoun(correctedCount, {
            one: "linha com correção",
            many: "linhas com correção",
            none: "Nenhuma linha com correção",
          })}
        </p>
      </div>
      {corrections.length === 0 ? (
        <p className="text-text-secondary px-4 py-3 text-sm">
          Nenhuma correção
        </p>
      ) : (
        <table className="w-full text-left text-sm">
          <thead className="text-text-secondary border-border-default border-b text-xs">
            <tr>
              <th className="px-4 py-2 font-semibold" scope="col">
                Tipo de correção
              </th>
              <th className="px-4 py-2 text-right font-semibold" scope="col">
                Ocorrências
              </th>
            </tr>
          </thead>
          <tbody className="divide-border-default divide-y">
            {corrections.map(({ correctionType, count }) => (
              <tr key={correctionType}>
                <td className="text-text-primary px-4 py-2.5">
                  {labelFor(correctionType)}
                </td>
                <td className="text-brand-navy px-4 py-2.5 text-right font-semibold tabular-nums">
                  {formatCount(count)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
