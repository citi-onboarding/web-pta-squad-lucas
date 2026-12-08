import { useEffect, useState } from "react";
import { useLocation, useSearchParams } from "react-router-dom";

import { SEARCH_RULES } from "./search-rules";

// Marks the address changes made by typing, so they do not overwrite the field.
const typedState = { typed: true };

// Keeps the search field and `?q=` together. `typed` is what the field holds;
// `searched` is the text in the address, which is the one requested.
export function useSearchText() {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const addressText = (searchParams.get("q") ?? "").slice(
    0,
    SEARCH_RULES.maxLength,
  );
  const searched = addressText.trim();

  const [typed, setTyped] = useState(addressText);
  const [seenKey, setSeenKey] = useState(location.key);

  // A change of address that typing did not make, such as the menu entry,
  // replaces what is in the field.
  if (location.key !== seenKey) {
    setSeenKey(location.key);

    if (!(location.state as typeof typedState | null)?.typed) {
      setTyped(addressText);
    }
  }

  function searchNow() {
    const text = typed.trim();

    if (text !== searched) {
      // Replaced, not pushed: each pause in typing would otherwise add a
      // history entry that "back" has to walk through.
      setSearchParams(text ? { q: text } : {}, {
        replace: true,
        state: typedState,
      });
    }
  }

  useEffect(() => {
    // A text too short to search, empty included, is applied at once; only a
    // text that will be searched waits out the pause between keystrokes.
    const wait =
      typed.trim().length < SEARCH_RULES.minLength
        ? 0
        : SEARCH_RULES.debounceMs;
    const timer = setTimeout(searchNow, wait);

    return () => clearTimeout(timer);
    // Only a new text or address restarts the pause.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typed, searched]);

  return { typed, setTyped, searched, searchNow };
}
