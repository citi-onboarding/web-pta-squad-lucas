import { SEARCH_RULES } from "../lib/search-rules";
import { countMessage, searchTexts } from "../lib/texts";

type ResultCountProps = {
  count: number;
  // The requested text; empty for the list of customers.
  text: string;
};

// Announced to screen readers when the results arrive. The count is also
// shown in the header of the block, so here it only stays for assistive tech.
export function ResultCount({ count, text }: ResultCountProps) {
  const isList = text === "";
  const limit = isList ? SEARCH_RULES.listLimit : SEARCH_RULES.resultLimit;

  return (
    // Positioned so the hidden text stays inside the workspace: without it, the
    // text is placed against the page, which then scrolls past the frame.
    <div className="relative" role="status">
      <p className="sr-only">{countMessage(count)}</p>
      {count === limit ? (
        <p className="text-text-secondary border-border-default bg-surface-table-head border-t px-4 py-2.5 text-xs">
          {isList ? searchTexts.listLimitReached : searchTexts.limitReached}
        </p>
      ) : null}
    </div>
  );
}
