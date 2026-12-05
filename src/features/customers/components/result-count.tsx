import { SEARCH_RULES } from "../lib/search-rules";
import { countMessage, searchTexts } from "../lib/texts";

// Announced to screen readers when the results arrive.
export function ResultCount({ count }: { count: number }) {
  return (
    <div className="mt-3" role="status">
      <p>{countMessage(count)}</p>
      {count === 0 ? <p className="text-sm">{searchTexts.accentHint}</p> : null}
      {count === SEARCH_RULES.resultLimit ? (
        <p className="text-sm">{searchTexts.limitReached}</p>
      ) : null}
    </div>
  );
}
