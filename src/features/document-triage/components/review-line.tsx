import {
  describeCandidate,
  productOfLine,
  statusLabels,
  writtenReading,
} from "../lib/order-review-labels";
import type { ValueState } from "../lib/proposal-marks";
import type { OrderProposal } from "../types/triage";
import { ProductChoice } from "./product-choice";
import {
  insetBox,
  rowLabel,
  stateRow,
  stateWord,
  valueCard,
} from "./proposal-styles";

type Line = OrderProposal["lines"][number];

// The card of each state and the color of its words; no dot repeats them.
const tones: Record<Line["status"], { card: ValueState; words: string }> = {
  linked: { card: "default", words: "text-proposal-success" },
  needs_choice: { card: "attention", words: "text-proposal-attention-ink" },
  unit_mismatch: { card: "attention", words: "text-proposal-attention-ink" },
  invalid_quantity: {
    card: "attention",
    words: "text-proposal-attention-ink",
  },
  not_found: { card: "error", words: "text-proposal-error" },
  inactive_product: { card: "error", words: "text-proposal-error" },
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
  const tone = tones[status];

  return (
    <li className={valueCard[tone.card]} data-state={tone.card}>
      <p className={stateRow}>
        <strong className={rowLabel}>Linha {lineNumber}</strong>{" "}
        <span className={`${stateWord} ${tone.words}`}>
          {statusLabels[status]}
        </span>
      </p>
      <p className="mt-1.5 text-sm [overflow-wrap:anywhere]">
        {line.asWritten.excerpt}
      </p>
      <p className="text-ink-soft mt-0.5 text-xs">
        Escrito: {writtenReading(line)}
      </p>
      {product ? (
        <div className={insetBox}>
          <p className="text-[13.5px] leading-[1.35] font-bold [overflow-wrap:anywhere]">
            {describeCandidate(product)}
          </p>
          <p className="text-ink-soft mt-0.5 text-[13px] tabular-nums">
            Quantidade: {line.quantity}
          </p>
        </div>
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
