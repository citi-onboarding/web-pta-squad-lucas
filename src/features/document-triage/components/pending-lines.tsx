import { useId } from "react";

import { SectionHeader } from "@/shared/components/section-header";

import { statusLabels } from "../lib/order-review-labels";
import type { PendingLine } from "../types/triage";
import { reviewCard, reviewMuted } from "./review-styles";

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
          <li className={reviewCard} key={line.lineNumber}>
            <strong className="font-semibold">Linha {line.lineNumber}</strong> ·{" "}
            {statusLabels[line.status]}
            <p className="mt-1 break-words">{line.excerpt}</p>
            <p className={reviewMuted}>
              Escrito: {[line.quantity, line.unit].filter(Boolean).join(" ")}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
