import type { Ref } from "react";

import { runColumns } from "../lib/run-columns";
import type { AgentRun } from "../types/agent-run";
import { AgentRunRow } from "./agent-run-row";
import { columnTracks } from "./agent-runs-layout";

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
          {/* Left to assistive technology in a card, drawn in the table. */}
          <div
            className={`sr-only @min-[940px]:not-sr-only @min-[940px]:grid ${columnTracks} @min-[940px]:bg-surface-table-head @min-[940px]:border-border-default @min-[940px]:border-b`}
            role="row"
          >
            {runColumns.map((column, index) => (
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
            <AgentRunRow key={run.id} run={run} />
          ))}
        </div>
      </div>
    </div>
  );
}
