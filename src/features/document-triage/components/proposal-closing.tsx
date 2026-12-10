import type { CSSProperties } from "react";

import { stepLabels } from "../lib/step-labels";
import type { TriageResult } from "../types/triage";
import { entrance, focusRing, smallTitle } from "./proposal-styles";

// ".pts": the notes, on the card surface with amber markers.
export function ProposalNotes({
  notes,
  staggerIndex,
}: {
  notes: TriageResult["notes"];
  // Its place in the entrance.
  staggerIndex: number;
}) {
  return (
    <section
      className={`border-line bg-surface-card rounded-proposal-card mt-3.5 border px-[18px] pt-4 pb-[18px] shadow-(--shadow-proposal-card) ${entrance}`}
      style={{ "--proposal-stagger-index": staggerIndex } as CSSProperties}
    >
      <h2 className={smallTitle}>Observações</h2>
      {notes.length === 0 ? (
        <p className="text-ink-soft mt-3 text-[13px]">Nenhuma observação.</p>
      ) : (
        <ul className="text-ink-soft marker:text-brand-amber mt-3 flex list-disc flex-col gap-2.5 pl-[18px] text-[13px] leading-[1.6]">
          {notes.map((note, index) => (
            <li key={index}>{note}</li>
          ))}
        </ul>
      )}
    </section>
  );
}

// "details.steps": the steps, folded.
export function ProposalSteps({
  steps,
  staggerIndex,
}: {
  steps: TriageResult["steps"];
  // Its place in the entrance.
  staggerIndex: number;
}) {
  return (
    <details
      className={`border-line bg-surface-card text-text-primary rounded-proposal-card mt-3.5 border ${entrance}`}
      style={{ "--proposal-stagger-index": staggerIndex } as CSSProperties}
    >
      <summary
        className={`rounded-proposal-card cursor-pointer px-[18px] py-3.5 font-semibold ${focusRing}`}
      >
        <h2 className="inline">Passo a passo</h2>
      </summary>
      <ol className="text-ink-soft flex list-decimal flex-col gap-1.5 pr-[18px] pb-4 pl-9 text-[13px] leading-[1.6]">
        {steps.map((step, index) => (
          <li key={index}>
            <strong>{stepLabels[step.kind]}</strong>:{" "}
            <span>{step.description}</span>
          </li>
        ))}
      </ol>
    </details>
  );
}
