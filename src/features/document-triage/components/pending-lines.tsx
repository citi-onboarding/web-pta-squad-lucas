import { useId } from "react";

import { SectionHeader } from "@/shared/components/section-header";

import { statusLabels } from "../lib/order-review-labels";
import type { PendingLine } from "../types/triage";

// The look these lines had beside the draft review, kept for the builder.
const lineCard =
  "border-border-default bg-surface-card mt-2 rounded-md border px-3 py-2.5";
const lineNote = "text-text-secondary text-xs";

export function PendingLines({ lines }: { lines: PendingLine[] }) {
  const titleId = useId();

  if (lines.length === 0) return null;

  return (
    <section
      aria-labelledby={titleId}
      className="border-border-default bg-surface-card mb-6 overflow-hidden rounded-lg border"
    >
      <SectionHeader
        icon="fileText"
        title="Itens do PDF para incluir"
        titleId={titleId}
      />
      <ul className="list-none px-4 pt-1 pb-4 pl-4">
        {lines.map((line) => (
          <li className={lineCard} key={line.lineNumber}>
            <strong className="font-semibold">Linha {line.lineNumber}</strong> ·{" "}
            {statusLabels[line.status]}
            <p className="mt-1 break-words">{line.excerpt}</p>
            <p className={lineNote}>
              Escrito: {[line.quantity, line.unit].filter(Boolean).join(" ")}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
