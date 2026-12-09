import {
  describeCandidate,
  productOfLine,
  statusLabels,
  writtenReading,
} from "../lib/order-review-labels";
import type { OrderProposal } from "../types/triage";
import { ProductChoice } from "./product-choice";
import { reviewCard, reviewMuted } from "./review-styles";

type Line = OrderProposal["lines"][number];

// The state in words stays; the dot only repeats it.
const dots: Record<Line["status"], string> = {
  linked: "bg-success",
  needs_choice: "bg-brand-amber",
  not_found: "bg-status-blocked",
  inactive_product: "bg-status-blocked",
  unit_mismatch: "bg-brand-amber",
  invalid_quantity: "bg-brand-amber",
};

type Props = {
  line: Line;
  lineNumber: number;
  status: Line["status"];
  inDraft: boolean;
  groupName: string;
  chosenProductId: string | undefined;
  onChoose: (productId: string) => void;
};

export function ReviewLine({
  line,
  lineNumber,
  status,
  inDraft,
  groupName,
  chosenProductId,
  onChoose,
}: Props) {
  const product = productOfLine(line, inDraft, chosenProductId);

  return (
    <li className={reviewCard}>
      <p className="flex flex-wrap items-center gap-x-2">
        <strong className="font-semibold">Linha {lineNumber}</strong>{" "}
        <span className="flex items-center gap-1.5 text-xs font-semibold">
          <span
            aria-hidden="true"
            className={`size-2 rounded-full ${dots[status]}`}
          />
          {statusLabels[status]}
        </span>
      </p>
      <p className="mt-1 break-words">{line.asWritten.excerpt}</p>
      <p className={reviewMuted}>Escrito: {writtenReading(line)}</p>
      {product ? (
        <>
          <p className="mt-1">{describeCandidate(product)}</p>
          <p className="tabular-nums">Quantidade: {line.quantity}</p>
        </>
      ) : null}
      {line.status === "needs_choice" ? (
        <ProductChoice
          candidates={line.candidates}
          chosenProductId={chosenProductId}
          groupName={groupName}
          lineNumber={lineNumber}
          onChoose={onChoose}
        />
      ) : null}
    </li>
  );
}
