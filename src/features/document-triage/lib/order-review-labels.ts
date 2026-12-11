import { formatCents } from "@/shared/lib/format-cents";

import type { OrderProposal } from "../types/triage";

type Line = OrderProposal["lines"][number];

export type Candidate = Line["candidates"][number];

export const statusLabels: Record<Line["status"], string> = {
  linked: "Ligado ao catálogo",
  needs_choice: "Escolha o produto",
  not_found: "Sem produto no catálogo",
  inactive_product: "Produto inativo",
  unit_mismatch: "Unidade diferente",
  invalid_quantity: "Quantidade não lida",
};

export function describeCandidate(candidate: Candidate) {
  return `${candidate.erpId} · ${candidate.description} · ${candidate.unit} · ${formatCents(candidate.listPriceCents)}`;
}

// The product a line shows once it is in the draft: its link or the chosen candidate.
export function productOfLine(
  line: Line,
  inDraft: boolean,
  chosenProductId: string | undefined,
): Candidate | undefined {
  if (!inDraft) return undefined;
  if (line.status === "linked") return line.candidates[0];

  return line.candidates.find(({ productId }) => productId === chosenProductId);
}

export function writtenReading(line: Line) {
  return [line.asWritten.quantity, line.asWritten.unit]
    .filter(Boolean)
    .join(" ");
}

// The summary's count of the lines in the draft, out of the document's lines.
export function linkedLinesText(linked: number, total: number) {
  return total === 1
    ? `${linked} de 1 linha ligada ao catálogo`
    : `${linked} de ${total} linhas ligadas ao catálogo`;
}

// An alert's label ("Linha 2:", "Títulos vencidos:"), shown in bold before the
// rest of its text, which is unchanged.
export function alertParts(alert: string): {
  label: string | null;
  text: string;
} {
  const colon = alert.indexOf(": ");

  return colon < 0
    ? { label: null, text: alert }
    : { label: alert.slice(0, colon + 1), text: alert.slice(colon + 2) };
}
