import type { ReactNode, Ref } from "react";

import { LineIcon } from "@/shared/components/line-icon";
import type { LineIconName } from "@/shared/components/line-icon";
import { RequestFailure } from "@/shared/components/request-failure";
import { SectionHeader } from "@/shared/components/section-header";

import { getCountNote } from "../lib/run-counts";
import type { AgentRun } from "../types/agent-run";
import { AgentRunsTable } from "./agent-runs-table";

type FocusRef = Ref<HTMLDivElement>;

// The framed section of the history, with the shared navy band.
function Panel({
  aside,
  announceAside = false,
  children,
}: {
  aside?: string;
  announceAside?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby="agent-runs-title"
      className="border-border-default bg-surface-card rounded-card mt-6 overflow-hidden border"
    >
      <SectionHeader
        announceAside={announceAside}
        aside={aside}
        icon="list"
        title="Histórico de execuções"
        titleId="agent-runs-title"
      />
      {children}
    </section>
  );
}

// A decorative tile above the text of a state.
function StateIcon({
  name,
  tone,
}: {
  name: LineIconName;
  tone: "navy" | "danger";
}) {
  return (
    <span className="bg-surface-track mb-4 grid size-13 place-items-center rounded-xl">
      <LineIcon name={name} size="h-6 w-6" tone={tone} />
    </span>
  );
}

// The centered body of the empty and failure states. It takes the focus.
const stateBody =
  "flex flex-col items-center px-6 py-14 text-center outline-none";

// The look of `RequestFailure` here: a centered title and reason, and the
// primary action of the portal (amber, with the navy pinned in the dark theme
// as `new-order-action` does), at least 44 px high.
const failureClassName =
  "[&>p:first-child]:text-brand-navy [&>p:nth-child(2)]:text-text-secondary mt-0! flex flex-col items-center [&>p:first-child]:text-[15px] [&>p:first-child]:font-semibold [&>p:nth-child(2)]:mt-1.5 [&>p:nth-child(2)]:max-w-md [&>p:nth-child(2)]:text-sm";
const retryButtonClassName =
  "bg-brand-amber text-brand-navy [--color-brand-navy:#0b1633] mt-4! inline-flex min-h-11 items-center justify-center rounded-lg px-5 text-sm font-semibold transition-colors hover:bg-[#f7b84d] motion-reduce:transition-none";

// Widths of the placeholder bars of a row, as in the prototype.
const placeholderBars = ["w-32", "w-52", "w-22", "w-28"];

export function HistoryLoading() {
  return (
    <Panel announceAside aside="Carregando execuções…">
      <div aria-hidden="true">
        {[0, 1, 2, 3, 4].map((row) => (
          <div
            className="border-border-default flex gap-4 border-b px-5 py-4 last:border-b-0"
            key={row}
          >
            {placeholderBars.map((width) => (
              <div
                className={`bg-surface-track h-3 max-w-[22%] rounded-full ${width}`}
                key={width}
              />
            ))}
          </div>
        ))}
      </div>
    </Panel>
  );
}

export function HistoryFailure({
  error,
  onRetry,
  retrying,
  focusRef,
}: {
  error: Error;
  onRetry: () => void;
  retrying: boolean;
  focusRef: FocusRef;
}) {
  return (
    <Panel>
      <div className={stateBody} ref={focusRef} tabIndex={-1}>
        <StateIcon name="circleAlert" tone="danger" />
        <RequestFailure
          buttonClassName={retryButtonClassName}
          className={failureClassName}
          error={error}
          onRetry={onRetry}
          retrying={retrying}
          title="Não foi possível carregar as execuções."
        />
      </div>
    </Panel>
  );
}

export function HistoryEmpty({ focusRef }: { focusRef: FocusRef }) {
  return (
    <Panel aside={getCountNote(0)}>
      <div className={stateBody} ref={focusRef} tabIndex={-1}>
        <StateIcon name="list" tone="navy" />
        <p className="text-brand-navy text-[15px] font-semibold">
          Nenhuma execução registrada.
        </p>
        <p className="text-text-secondary mt-1.5 max-w-md text-sm">
          As execuções aparecem aqui assim que o agente ler um documento.
        </p>
      </div>
    </Panel>
  );
}

export function HistoryRuns({
  runs,
  focusRef,
}: {
  runs: AgentRun[];
  focusRef: FocusRef;
}) {
  return (
    <Panel aside={getCountNote(runs.length)}>
      <AgentRunsTable focusRef={focusRef} runs={runs} />
    </Panel>
  );
}
