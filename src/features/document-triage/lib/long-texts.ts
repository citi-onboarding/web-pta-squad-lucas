import type { AsWritten } from "../types/contract-proposal";
import { documentTexts } from "./proposal-texts";
import type { ProposalField } from "./proposal-texts";

// Beyond this, the document texts of a value are shortened to two lines with
// "ver completo". A character count, because the panel width changes.
export const LONG_TEXTS_LENGTH = 160;

export function hasLongTexts(value: ProposalField, asWritten: AsWritten) {
  const length = documentTexts(value, asWritten).reduce(
    (total, { text }) => total + text.length,
    0,
  );

  return length > LONG_TEXTS_LENGTH;
}
