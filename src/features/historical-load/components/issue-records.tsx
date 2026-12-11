import { useState } from "react";

import { formatCount } from "../lib/format-count";
import type { ChosenIssue, IssueGroup } from "../types/load-report";
import { Chevron } from "./chevron";

const FIRST_RECORDS = 5;

// "Linha N", followed by the key of the row when it has one.
function issueName(rowNumber: number, key: string | null) {
  return key === null ? `Linha ${rowNumber}` : `Linha ${rowNumber} · ${key}`;
}

// The records of an open group: the first five, or all of them on demand.
export function IssueRecords({
  sourceFile,
  group,
  onChoose,
}: {
  sourceFile: string;
  group: IssueGroup;
  onChoose: (issue: ChosenIssue) => void;
}) {
  const [showAll, setShowAll] = useState(false);
  const total = group.issues.length;
  const shown = showAll ? group.issues : group.issues.slice(0, FIRST_RECORDS);

  return (
    <div className="px-4 pt-1 pb-3">
      <table className="w-full text-left text-sm">
        <thead className="text-text-secondary border-border-default border-b text-xs">
          <tr>
            <th className="py-2 pr-3 font-semibold" scope="col">
              Linha de origem
            </th>
            <th className="py-2 font-semibold" scope="col">
              Identificador
            </th>
            <td aria-hidden="true" />
          </tr>
        </thead>
        <tbody className="divide-border-default divide-y">
          {shown.map((issue) => (
            <tr
              className="group hover:bg-surface-hover relative transition-colors duration-150 motion-reduce:transition-none"
              key={issue.id}
            >
              <th className="py-1 pr-3 text-left font-normal" scope="row">
                <button
                  aria-label={issueName(issue.rowNumber, issue.key)}
                  className="text-brand-navy focus-visible:after:outline-brand-navy min-h-9 cursor-pointer font-semibold tabular-nums group-hover:underline after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2"
                  onClick={() =>
                    onChoose({
                      id: issue.id,
                      sourceFile,
                      rowNumber: issue.rowNumber,
                      problemType: group.problemType,
                      outcome: group.outcome,
                    })
                  }
                  type="button"
                >
                  {issue.rowNumber}
                </button>
              </th>
              <td className="text-text-primary py-1 break-all">
                {issue.key ?? "—"}
              </td>
              <td aria-hidden="true" className="w-6 py-1 text-right">
                <Chevron className="ml-auto" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="text-text-secondary mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <p>{`${formatCount(shown.length)} de ${formatCount(total)} registros`}</p>
        {total > FIRST_RECORDS ? (
          <button
            className="text-brand-navy min-h-9 cursor-pointer font-semibold underline underline-offset-2"
            onClick={() => setShowAll((value) => !value)}
            type="button"
          >
            {showAll ? "Mostrar menos" : "Ver todos os registros"}
          </button>
        ) : null}
      </div>
    </div>
  );
}
