import { formatCount } from "../lib/format-count";
import { labelFor } from "../lib/load-labels";
import type { ChosenIssue, IssueGroup } from "../types/load-report";
import { OutcomeTag } from "./outcome-tag";

function Chevron() {
  return (
    <svg
      aria-hidden="true"
      className="text-text-secondary size-4 shrink-0 duration-200 group-open:rotate-90 motion-safe:transition-transform"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}

// "Linha N", followed by the key of the row when it has one.
function issueName(rowNumber: number, key: string | null) {
  return key === null ? `Linha ${rowNumber}` : `Linha ${rowNumber} · ${key}`;
}

// One native `details` per problem type and outcome: it opens to the problems
// of the group, in the order received.
type ProblemGroupsProps = {
  sourceFile: string;
  groups: IssueGroup[];
  onChoose: (issue: ChosenIssue) => void;
};

function ProblemGroup({
  sourceFile,
  group,
  onChoose,
}: Omit<ProblemGroupsProps, "groups"> & { group: IssueGroup }) {
  return (
    <details className="group">
      <summary className="hover:bg-surface-hover flex min-h-11 cursor-pointer list-none items-center gap-3 px-4 py-2.5 text-sm focus-visible:-outline-offset-2 [&::-webkit-details-marker]:hidden">
        <Chevron />
        <span className="text-text-primary min-w-0 flex-1">
          {labelFor(group.problemType)}
        </span>
        {group.outcome === null ? null : <OutcomeTag outcome={group.outcome} />}
        <span className="text-brand-navy min-w-8 text-right font-semibold tabular-nums">
          {formatCount(group.count)}
        </span>
      </summary>
      <ul className="flex flex-wrap gap-2 px-4 pt-1 pb-3">
        {group.issues.map((issue) => (
          <li key={issue.id}>
            <button
              className="border-border-default text-text-primary hover:bg-surface-hover min-h-9 rounded-md border px-2.5 text-xs tabular-nums"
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
              {issueName(issue.rowNumber, issue.key)}
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}

export function ProblemGroups({
  sourceFile,
  groups,
  onChoose,
}: ProblemGroupsProps) {
  if (groups.length === 0) {
    return (
      <p className="text-text-secondary px-4 py-3 text-sm">
        Nenhum problema registrado
      </p>
    );
  }

  return (
    <ul className="divide-border-default divide-y">
      {groups.map((group) => (
        <li key={`${group.problemType}:${group.outcome ?? ""}`}>
          <ProblemGroup
            group={group}
            onChoose={onChoose}
            sourceFile={sourceFile}
          />
        </li>
      ))}
    </ul>
  );
}
