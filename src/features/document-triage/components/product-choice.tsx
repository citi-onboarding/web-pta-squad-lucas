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
    <fieldset className="mt-2 min-w-0">
      <legend className="text-brand-navy font-semibold">
        Escolha o produto da linha {lineNumber}
      </legend>
      {candidates.map((candidate) => (
        <label
          className="border-border-default hover:bg-surface-hover has-checked:border-focus has-checked:bg-surface-selected text-text-primary bg-surface-card mt-2 flex cursor-pointer items-start gap-3 rounded-md border px-3 py-2.5 has-disabled:cursor-not-allowed has-disabled:opacity-60 motion-safe:transition-colors motion-reduce:transition-none"
          key={candidate.productId}
        >
          <input
            checked={candidate.productId === chosenProductId}
            className="accent-brand-navy mt-1"
            disabled={!candidate.active}
            name={groupName}
            onChange={() => onChoose(candidate.productId)}
            type="radio"
          />
          <span className="min-w-0">
            {describeCandidate(candidate)}
            {candidate.active ? "" : " · inativo"}
            {candidate.unitMatches ? "" : " · unidade diferente"}
          </span>
        </label>
      ))}
    </fieldset>
  );
}
