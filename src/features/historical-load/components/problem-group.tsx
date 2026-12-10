import { useId, useState } from "react";

import { formatCount } from "../lib/format-count";
import { labelFor } from "../lib/load-labels";
import type { ChosenIssue, IssueGroup } from "../types/load-report";
import { Chevron } from "./chevron";
import { IssueRecords } from "./issue-records";
import { OutcomeTag } from "./outcome-tag";

// A disclosure: its button states whether the body is expanded. The body is
// mounted only while open, so closed records are neither reachable nor
// announced; the rows grow from 0fr to 1fr in 220 ms.
export function ProblemGroup({
  sourceFile,
  group,
  onChoose,
}: {
  sourceFile: string;
  group: IssueGroup;
  onChoose: (issue: ChosenIssue) => void;
}) {
  const bodyId = useId();
  const [open, setOpen] = useState(false);

  return (
    <div className={open ? "bg-highlight/40" : ""}>
      <button
        aria-controls={bodyId}
        aria-expanded={open}
        className={`hover:bg-highlight/60 flex min-h-11 w-full cursor-pointer items-center gap-3 px-4 py-2.5 text-left text-sm transition-colors duration-150 focus-visible:-outline-offset-2 motion-reduce:transition-none ${
          open ? "bg-highlight" : ""
        }`}
        onClick={() => setOpen((value) => !value)}
        type="button"
      >
        <Chevron
          className={`shrink-0 transition-transform duration-[220ms] motion-reduce:transition-none ${
            open ? "rotate-90" : ""
          }`}
        />
        <span className="text-text-primary min-w-0 flex-1">
          {labelFor(group.problemType)}
        </span>
        {group.outcome === null ? null : <OutcomeTag outcome={group.outcome} />}
        <span className="text-brand-navy min-w-8 text-right font-semibold tabular-nums">
          {formatCount(group.count)}
        </span>
      </button>
      <div
        className={`grid transition-[grid-template-rows] duration-[220ms] motion-reduce:transition-none ${
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        }`}
        id={bodyId}
      >
        <div className="min-h-0 overflow-hidden">
          {open ? (
            <IssueRecords
              group={group}
              onChoose={onChoose}
              sourceFile={sourceFile}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
