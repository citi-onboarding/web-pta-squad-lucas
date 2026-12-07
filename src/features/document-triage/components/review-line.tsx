import {
  describeCandidate,
  productOfLine,
  statusLabels,
  writtenReading,
} from "../lib/order-review-labels";
import type { OrderProposal } from "../types/triage";
import { ProductChoice } from "./product-choice";

type Line = OrderProposal["lines"][number];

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
    <li className="mt-3">
      <strong>Linha {lineNumber}</strong> · {statusLabels[status]}
      <p>{line.asWritten.excerpt}</p>
      <p>Escrito: {writtenReading(line)}</p>
      {product ? (
        <>
          <p>{describeCandidate(product)}</p>
          <p>Quantidade: {line.quantity}</p>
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
