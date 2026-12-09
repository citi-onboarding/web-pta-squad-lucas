import type { ReactNode } from "react";

import { formatDate, formatTime } from "../lib/format-date-time";
import { formatDuration } from "../lib/format-duration";
import { formatMoney } from "../lib/format-money";
import { getTokenLines } from "../lib/format-tokens";
import {
  getDocumentTypeLabel,
  getResultLabel,
  getResultTone,
} from "../lib/run-labels";
import type { ResultTone } from "../lib/run-labels";
import type { RunColumn } from "../lib/run-columns";
import type { AgentRun } from "../types/agent-run";
import { columnTracks, leftRule, tableCell } from "./agent-runs-layout";
import { ToolNames } from "./tool-names";

// A card line: the column name, then the value at the same x in every card.
const cardLine = "border-border-default border-t py-[11px]";

const toneClasses: Record<ResultTone, string> = {
  neutral: "text-text-primary",
  warning: "text-warning font-semibold",
  danger: "text-danger font-semibold",
};

// A value of the table that a card shows beside its column name.
function LabelledCell({
  label,
  className = "",
  children,
}: {
  label: RunColumn;
  className?: string;
  children: ReactNode;
}) {
  return (
    <>
      {/* Read by sight only: assistive technology has the column header. */}
      <span
        aria-hidden="true"
        className={`${cardLine} text-text-primary col-[1] pr-3 text-sm font-semibold @min-[940px]:hidden`}
      >
        {label}
      </span>
      <div
        className={`${cardLine} border-border-default col-[2/4] min-w-0 ${tableCell} ${leftRule} ${className}`}
        role="cell"
      >
        {children}
      </div>
    </>
  );
}

export function AgentRunRow({ run }: { run: AgentRun }) {
  const [input, output] = getTokenLines(run.inputTokens, run.outputTokens);
  const tone = getResultTone(run.result);

  return (
    <div
      className={`border-border-default grid grid-cols-[118px_minmax(0,1fr)_auto] border-b p-4 text-[13px] tabular-nums last:border-b-0 @min-[940px]:p-0 ${columnTracks}`}
      role="row"
    >
      {/* In a card, the date and time sit at the right of the first line. */}
      <div
        className={`text-text-secondary col-[3] row-[1] flex gap-1.5 pb-[11px] pl-3 whitespace-nowrap @min-[940px]:gap-0 ${tableCell} @min-[940px]:text-text-primary`}
        role="cell"
      >
        <span>{formatDate(run.startedAt)}</span>
        <span className="text-text-secondary">{formatTime(run.startedAt)}</span>
      </div>
      {/* In a card, the result label is at the left of the first line. */}
      <div
        className={`border-border-default col-[1/3] row-[1] min-w-0 pb-[11px] text-base ${tableCell} ${leftRule} @min-[940px]:text-[13px]`}
        role="cell"
      >
        <span className={toneClasses[tone]} data-tone={tone}>
          {getResultLabel(run.result)}
        </span>
      </div>
      <LabelledCell label="Documento">
        {getDocumentTypeLabel(run.documentType)}
      </LabelledCell>
      <LabelledCell className="whitespace-nowrap" label="Custo estimado">
        {formatMoney(run.estimatedCostMicrocents)}
      </LabelledCell>
      <LabelledCell className="whitespace-nowrap" label="Duração">
        {formatDuration(run.durationMs)}
      </LabelledCell>
      <LabelledCell label="Tokens">
        <span>{input}</span>
        {/* Joins the two lines of the table into one line of a card. */}
        <span className="@min-[940px]:hidden"> · </span>
        <span className="@min-[940px]:text-text-secondary">{output}</span>
      </LabelledCell>
      <LabelledCell label="Ferramentas chamadas">
        <ToolNames names={run.toolsCalled} refused={false} />
      </LabelledCell>
      <LabelledCell label="Ferramentas recusadas">
        <ToolNames names={run.toolsRefused} refused />
      </LabelledCell>
    </div>
  );
}
