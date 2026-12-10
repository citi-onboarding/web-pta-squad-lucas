import { useId } from "react";

import { SectionHeader } from "@/shared/components/section-header";

import { formatCount } from "../lib/format-count";
import { sourceNameFor } from "../lib/source-names";
import type { ChosenIssue, LoadFile } from "../types/load-report";
import { CorrectionsByType } from "./corrections-by-type";
import { MetricStrip } from "./metric-strip";
import { ProblemGroups } from "./problem-groups";

// The four numbers of the file, smaller than those of the overview.
function FileStrip({ file }: { file: LoadFile }) {
  return (
    <MetricStrip
      items={[
        { label: "Lidas", value: formatCount(file.readCount) },
        { label: "Carregadas", value: formatCount(file.loadedCount) },
        { label: "Descartadas", value: formatCount(file.discardedCount) },
        { label: "Pendentes", value: formatCount(file.pendingCount) },
      ]}
      size="compact"
    />
  );
}

// The analysis of the selected file. The screen keys it by the file, so its
// open groups and "see all" states start over when another file is chosen.
export function FileAnalysis({
  file,
  onChooseIssue,
}: {
  file: LoadFile;
  onChooseIssue: (issue: ChosenIssue) => void;
}) {
  const titleId = useId();
  const sourceName = sourceNameFor(file.sourceFile);
  const name = sourceName ?? file.sourceFile;

  return (
    <section
      aria-labelledby={titleId}
      className="border-border-default bg-surface-card overflow-hidden rounded-lg border"
    >
      <SectionHeader
        icon="fileCheck"
        title={`Análise do arquivo · ${name}`}
        titleId={titleId}
      />
      <div className="animate-results-in space-y-5 p-4 motion-reduce:animate-none">
        <div>
          {sourceName ? (
            <p className="text-text-secondary text-sm break-words">
              {file.sourceFile}
            </p>
          ) : null}
          <FileStrip file={file} />
        </div>
        <CorrectionsByType
          correctedCount={file.correctedCount}
          corrections={file.correctionsByType}
        />
        <ProblemGroups
          groups={file.issueGroups}
          onChoose={onChooseIssue}
          sourceFile={file.sourceFile}
        />
      </div>
    </section>
  );
}
