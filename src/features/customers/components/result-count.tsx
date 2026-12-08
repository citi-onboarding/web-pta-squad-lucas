import { SEARCH_RULES } from "../lib/search-rules";
import { countMessage, searchTexts } from "../lib/texts";

// Announced to screen readers when the results arrive. The count is also
// shown in the header of the block, so here it only stays for assistive tech.
export function ResultCount({ count }: { count: number }) {
  return (
    // Positioned so the hidden text stays inside the workspace: without it, the
    // text is placed against the page, which then scrolls past the frame.
    <div className="relative" role="status">
      <p className="sr-only">{countMessage(count)}</p>
      {count === 0 ? (
        <p className="text-text-muted text-sm">{searchTexts.accentHint}</p>
      ) : null}
      {count === SEARCH_RULES.resultLimit ? (
        <p className="text-text-secondary border-border-default bg-surface-table-head border-t px-4 py-2.5 text-xs">
          {searchTexts.limitReached}
        </p>
      ) : null}
    </div>
  );
}
