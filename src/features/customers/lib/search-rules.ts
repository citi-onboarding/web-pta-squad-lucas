export const SEARCH_RULES = {
  // Shorter texts would match too much to be useful, so they are not requested.
  // An empty text is not a search: it lists the reader's customers.
  minLength: 2,
  // The server refuses longer texts.
  maxLength: 100,
  // The server returns at most this many, without saying whether more exist.
  resultLimit: 20,
  // The same, for the list of an empty text.
  listLimit: 100,
  // Long enough to skip the keystrokes of a fast typist, short enough to feel
  // immediate.
  debounceMs: 120,
} as const;

// An empty text lists the customers; a longer one is searched.
export const isRequested = (text: string) =>
  text.length === 0 || text.length >= SEARCH_RULES.minLength;
