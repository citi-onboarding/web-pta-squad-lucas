import { describeCandidate } from "../lib/order-review-labels";
import type { Candidate } from "../lib/order-review-labels";
import { choiceControl, choiceRow } from "./proposal-styles";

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
    <fieldset className="mt-3 min-w-0">
      <legend className="text-[13.5px] leading-[1.35] font-bold">
        Escolha o produto da linha {lineNumber}
      </legend>
      {candidates.map((candidate) => (
        <label className={choiceRow} key={candidate.productId}>
          <input
            checked={candidate.productId === chosenProductId}
            className={choiceControl}
            disabled={!candidate.active}
            name={groupName}
            onChange={() => onChoose(candidate.productId)}
            type="radio"
          />
          <span className="min-w-0 [overflow-wrap:anywhere]">
            {describeCandidate(candidate)}
            {candidate.active ? "" : " · inativo"}
            {candidate.unitMatches ? "" : " · unidade diferente"}
          </span>
        </label>
      ))}
    </fieldset>
  );
}
