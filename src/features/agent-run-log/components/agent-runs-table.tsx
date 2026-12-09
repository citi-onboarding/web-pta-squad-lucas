import type { ReactNode, Ref } from "react";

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
import type { AgentRun } from "../types/agent-run";

const columns = [
  "Data e hora",
  "Resultado",
  "Documento",
  "Custo estimado",
  "Duração",
  "Tokens",
  "Ferramentas chamadas",
  "Ferramentas recusadas",
] as const;

// One DOM for both layouts (as `SyncRunsTable`). The history body is a size
// container: from 940 px, the sum of the column minimums, the rows are a grid
// of eight columns; below that each row is a card.
const tableColumns =
  "@min-[940px]:grid-cols-[minmax(108px,.9fr)_minmax(116px,1.3fr)_minmax(99px,.9fr)_minmax(118px,1fr)_minmax(93px,.8fr)_minmax(116px,1fr)_minmax(149px,1.2fr)_minmax(141px,1.2fr)]";

// A table cell centers what it holds on both axes.
const tableCell =
  "@min-[940px]:col-auto @min-[940px]:row-auto @min-[940px]:flex @min-[940px]:flex-col @min-[940px]:items-center @min-[940px]:justify-center @min-[940px]:border-t-0 @min-[940px]:px-4 @min-[940px]:py-[18px] @min-[940px]:text-center";
const ruled = "@min-[940px]:border-l";

// A card line: the column name, then the value at the same x in every card.
const cardLine = "border-border-default border-t py-[11px]";

const toneClasses: Record<ResultTone, string> = {
  neutral: "text-text-primary",
  warning: "text-warning font-semibold",
  danger: "text-danger font-semibold",
};

function LabelledCell({
  label,
  className = "",
  children,
}: {
  label: (typeof columns)[number];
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
        className={`${cardLine} border-border-default col-[2/4] min-w-0 ${tableCell} ${ruled} ${className}`}
        role="cell"
      >
        {children}
      </div>
    </>
  );
}

// Names are text nodes only, each isolated so that a direction character cannot
// reorder the rest of the cell. Refused names are model text: quoted, in the
// danger color, and free to wrap anywhere inside their own cell.
function ToolNames({ names, refused }: { names: string[]; refused: boolean }) {
  if (names.length === 0) {
    return <span className="text-text-secondary">Nenhuma</span>;
  }

  return (
    <ul
      className={`max-w-full min-w-0 font-mono text-xs leading-5 ${
        refused ? "text-danger [overflow-wrap:anywhere]" : "break-words"
      }`}
    >
      {names.map((name, index) => (
        // Repeats are kept, so the position is the identity.
        <li key={index}>
          {refused ? '"' : null}
          <bdi>{name}</bdi>
          {refused ? '"' : null}
        </li>
      ))}
    </ul>
  );
}

function RunRow({ run }: { run: AgentRun }) {
  const [input, output] = getTokenLines(run.inputTokens, run.outputTokens);
  const tone = getResultTone(run.result);

  return (
    <div
      className={`border-border-default grid grid-cols-[118px_minmax(0,1fr)_auto] border-b p-4 text-[13px] tabular-nums last:border-b-0 @min-[940px]:p-0 ${tableColumns}`}
      role="row"
    >
      <div
        className={`text-text-secondary col-[3] row-[1] flex gap-1.5 pb-[11px] pl-3 whitespace-nowrap @min-[940px]:gap-0 ${tableCell} @min-[940px]:text-text-primary`}
        role="cell"
      >
        <span>{formatDate(run.startedAt)}</span>
        <span className="text-text-secondary">{formatTime(run.startedAt)}</span>
      </div>
      <div
        className={`border-border-default col-[1/3] row-[1] min-w-0 pb-[11px] text-base ${tableCell} ${ruled} @min-[940px]:text-[13px]`}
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

export function AgentRunsTable({
  runs,
  focusRef,
}: {
  runs: AgentRun[];
  focusRef: Ref<HTMLDivElement>;
}) {
  return (
    <div className="@container">
      <div
        aria-label="Execuções do agente de triagem"
        className="outline-none"
        ref={focusRef}
        role="table"
        tabIndex={-1}
      >
        <div role="rowgroup">
          <div
            className={`sr-only @min-[940px]:not-sr-only @min-[940px]:grid ${tableColumns} @min-[940px]:bg-surface-table-head @min-[940px]:border-border-default @min-[940px]:border-b`}
            role="row"
          >
            {columns.map((column, index) => (
              <div
                className={`border-border-default text-text-secondary flex items-center justify-center px-4 py-3.5 text-center text-xs font-semibold ${index > 0 ? "border-l" : ""}`}
                key={column}
                role="columnheader"
              >
                {column}
              </div>
            ))}
          </div>
        </div>
        <div role="rowgroup">
          {runs.map((run) => (
            <RunRow key={run.id} run={run} />
          ))}
        </div>
      </div>
    </div>
  );
}
