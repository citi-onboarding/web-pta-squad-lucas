import { formatCount } from "../lib/format-count";
import { getOutcome, labelFor } from "../lib/load-labels";
import type { OutcomeTone } from "../lib/load-labels";
import type { IssueGroup, LoadOutcome } from "../types/load-report";

// The word carries the meaning; the color only reinforces it. The amber,
// slate and highlight tokens are remapped by the dark theme.
const toneClasses: Record<OutcomeTone, string> = {
  warning: "border-amber-200 bg-amber-50 text-amber-900",
  neutral: "border-slate-300 bg-slate-100 text-slate-600",
  info: "border-highlight-line bg-highlight text-ink-soft",
};

export function OutcomeTag({ outcome }: { outcome: LoadOutcome }) {
  const { label, tone } = getOutcome(outcome);

  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-xs font-semibold ${toneClasses[tone]}`}
    >
      {label}
    </span>
  );
}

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
function ProblemGroup({ group }: { group: IssueGroup }) {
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

export function ProblemGroups({ groups }: { groups: IssueGroup[] }) {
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
          <ProblemGroup group={group} />
        </li>
      ))}
    </ul>
  );
}
