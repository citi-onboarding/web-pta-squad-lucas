// There is no minimum length: any text is searched. An empty text is not a
// search: it lists the reader's customers.
export const SEARCH_RULES = {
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
