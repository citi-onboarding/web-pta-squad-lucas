import type { CSSProperties } from "react";

import type { ContractTimeline, NoticeStatus } from "../lib/contract-timeline";

// ".nd": the end points of the term.
const node =
  "shadow-(--shadow-proposal-card) motion-safe:animate-proposal-node border-proposal-node-ring absolute top-0 z-1 -ml-[9px] size-[18px] rounded-full border-[3px]";

// ".tdot".
const labelDot = "mt-[3px] size-2 shrink-0 rounded-full";

// ".tchip": the status of the dates, by its tone.
const statusTones: Record<NoticeStatus["tone"], string> = {
  ok: "text-proposal-success bg-proposal-success-soft border-current",
  attention:
    "text-proposal-attention-ink bg-proposal-attention-soft border-proposal-attention-line",
  error:
    "text-proposal-error bg-proposal-error-soft border-proposal-error-line",
};

// ".tx": a small capital label over its date.
function TimelineLabel({
  label,
  day,
  align,
  dot,
}: {
  label: string;
  day: string;
  align: string;
  dot: string;
}) {
  return (
    <div className={`flex min-w-0 items-start gap-1.5 ${align}`}>
      <i className={dot} />
      <span className="text-muted min-w-0 text-[11px] leading-[1.25]">
        <span className="block font-bold tracking-[0.04em] uppercase">
          {label}
        </span>{" "}
        <span className="text-proposal-ink block text-[11px] leading-[1.3] font-semibold whitespace-nowrap tabular-nums">
          {day}
        </span>
      </span>
    </div>
  );
}

// The term from start to end, with the notice deadline at its place, and the
// status of the dates under it. The drawing repeats the values below, so it
// is hidden from assistive technology; the status is read.
export function ContractTimelineView({
  timeline,
  status,
}: {
  timeline: ContractTimeline | null;
  // Only while the deadline is shown.
  status: NoticeStatus | null;
}) {
  if (!timeline) {
    return null;
  }

  const { start, end, deadline } = timeline;
  const shownStatus = deadline ? status : null;

  return (
    <div
      className="border-line bg-proposal-surface-inset rounded-proposal-card mx-0.5 border px-3.5 pt-3.5 pb-3"
      data-testid="contract-timeline"
    >
      <div aria-hidden="true">
        <div className="relative mx-[9px] h-[18px]">
          {/* A flat, neutral track. */}
          <span className="bg-highlight-line motion-safe:animate-proposal-track absolute inset-x-0 top-[7px] h-1 origin-left rounded-full" />
          <span className={`${node} bg-brand-navy left-0`} />
          {deadline ? (
            <span
              className="bg-brand-amber motion-safe:animate-proposal-tick absolute -top-px z-1 -ml-[1.5px] h-5 w-[3px] rounded-[2px] shadow-(--shadow-proposal-tick-halo)"
              data-timeline-tick=""
              style={{ left: `${deadline.position}%` } as CSSProperties}
            />
          ) : null}
          <span className={`${node} bg-proposal-changed left-full`} />
        </div>
        <div
          className={`mt-3 grid gap-2 ${deadline ? "grid-cols-3" : "grid-cols-2"}`}
        >
          <TimelineLabel
            align=""
            day={start}
            dot={`${labelDot} bg-brand-navy`}
            label="Início"
          />
          {deadline ? (
            <TimelineLabel
              align="justify-center"
              day={deadline.day}
              dot="bg-brand-amber mt-px h-3 w-[3px] shrink-0 rounded-[2px]"
              label="Aviso"
            />
          ) : null}
          <TimelineLabel
            align="justify-end"
            day={end}
            dot={`${labelDot} bg-proposal-changed`}
            label="Fim"
          />
        </div>
      </div>
      {shownStatus ? (
        <p className="border-line mt-2.5 flex justify-center border-t pt-2.5">
          <span
            className={`motion-safe:animate-proposal-status inline-flex items-center gap-1.5 rounded-full border px-2.5 py-[3px] text-[11.5px] leading-[1.35] font-bold whitespace-nowrap ${statusTones[shownStatus.tone]}`}
          >
            <i
              aria-hidden="true"
              className="size-1.5 rounded-full bg-current"
            />
            {shownStatus.text}
          </span>
        </p>
      ) : null}
    </div>
  );
}
