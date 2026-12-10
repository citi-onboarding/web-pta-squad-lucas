import { useId } from "react";
import type { ReactNode } from "react";

import { LineIcon } from "@/shared/components/line-icon";
import { MetricGroup } from "@/shared/components/metric-group";

import { formatCorrected, formatCount } from "../lib/format-count";
import { labelFor } from "../lib/load-labels";
import type { ChosenIssue, LoadFile } from "../types/load-report";
import { ProblemGroups } from "./problem-groups";

// A titled block of a card, named by its heading.
function Block({ title, children }: { title: string; children: ReactNode }) {
  const titleId = useId();

  return (
    <section
      aria-labelledby={titleId}
      className="border-border-default min-w-0 overflow-hidden rounded-lg border"
    >
      <h3
        className="bg-surface-table-head text-brand-navy border-border-default border-b px-4 py-2.5 text-sm font-semibold"
        id={titleId}
      >
        {title}
      </h3>
      {children}
    </section>
  );
}

function Corrections({
  corrections,
}: {
  corrections: LoadFile["correctionsByType"];
}) {
  if (corrections.length === 0) {
    return (
      <p className="text-text-secondary px-4 py-3 text-sm">Nenhuma correção</p>
    );
  }

  return (
    <ul className="divide-border-default divide-y">
      {corrections.map(({ correctionType, count }) => (
        <li
          className="flex min-h-11 items-center justify-between gap-4 px-4 py-2.5 text-sm"
          key={correctionType}
        >
          <span className="text-text-primary min-w-0">
            {labelFor(correctionType)}
          </span>
          <span className="text-brand-navy font-semibold tabular-nums">
            {formatCount(count)}
          </span>
        </li>
      ))}
    </ul>
  );
}

// One card per spreadsheet of the run.
export function LoadFileCard({
  file,
  onChooseIssue,
}: {
  file: LoadFile;
  onChooseIssue: (issue: ChosenIssue) => void;
}) {
  const titleId = useId();

  return (
    <section
      aria-labelledby={titleId}
      className="border-border-default bg-surface-card rounded-card mt-6 overflow-hidden border"
    >
      <div className="border-border-default flex items-center gap-2.5 border-b px-5 py-3.5">
        <LineIcon name="fileText" tone="navy" />
        <h2
          className="text-brand-navy min-w-0 font-mono text-[15px] font-semibold break-all"
          id={titleId}
        >
          {file.sourceFile}
        </h2>
      </div>
      <div className="p-5">
        <MetricGroup
          className=""
          metrics={[
            { label: "Lidas", value: formatCount(file.readCount) },
            {
              label: "Carregadas",
              value: formatCount(file.loadedCount),
              detail: formatCorrected(file.correctedCount),
            },
            { label: "Descartadas", value: formatCount(file.discardedCount) },
            { label: "Pendentes", value: formatCount(file.pendingCount) },
          ]}
        />
        <div className="mt-5 grid items-start gap-5 lg:grid-cols-2">
          <Block title="Correções por tipo">
            <Corrections corrections={file.correctionsByType} />
          </Block>
          <Block title="Problemas por tipo">
            <ProblemGroups
              groups={file.issueGroups}
              onChoose={onChooseIssue}
              sourceFile={file.sourceFile}
            />
          </Block>
        </div>
      </div>
    </section>
  );
}
