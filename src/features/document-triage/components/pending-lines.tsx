import { useId } from "react";

import { statusLabels } from "../lib/order-review-labels";
import type { PendingLine } from "../types/triage";

export function PendingLines({ lines }: { lines: PendingLine[] }) {
  const titleId = useId();

  if (lines.length === 0) return null;

  return (
    <section aria-labelledby={titleId} className="mb-6">
      <h2 className="text-lg font-semibold" id={titleId}>
        Itens do PDF para incluir
      </h2>
      <ul className="list-none pl-0">
        {lines.map((line) => (
          <li className="mt-2" key={line.lineNumber}>
            <strong>Linha {line.lineNumber}</strong> ·{" "}
            {statusLabels[line.status]}
            <p>{line.excerpt}</p>
            <p>
              Escrito: {[line.quantity, line.unit].filter(Boolean).join(" ")}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
