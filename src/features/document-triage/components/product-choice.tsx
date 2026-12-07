import { describeCandidate } from "../lib/order-review-labels";
import type { Candidate } from "../lib/order-review-labels";

type Props = {
  lineNumber: number;
  groupName: string;
  candidates: Candidate[];
  chosenProductId: string | undefined;
  onChoose: (productId: string) => void;
};

export function ProductChoice({
  lineNumber,
  groupName,
  candidates,
  chosenProductId,
  onChoose,
}: Props) {
  return (
    <fieldset className="mt-1 min-w-0">
      <legend>Escolha o produto da linha {lineNumber}</legend>
      {candidates.map((candidate) => (
        <label className="flex items-start gap-2" key={candidate.productId}>
          <input
            checked={candidate.productId === chosenProductId}
            disabled={!candidate.active}
            name={groupName}
            onChange={() => onChoose(candidate.productId)}
            type="radio"
          />
          <span>
            {describeCandidate(candidate)}
            {candidate.active ? "" : " · inativo"}
            {candidate.unitMatches ? "" : " · unidade diferente"}
          </span>
        </label>
      ))}
    </fieldset>
  );
}
