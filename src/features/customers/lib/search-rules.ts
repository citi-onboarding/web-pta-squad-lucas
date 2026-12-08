export const SEARCH_RULES = {
  // Shorter texts would match too much to be useful, so nothing is requested.
  minLength: 2,
  // The server refuses longer texts.
  maxLength: 100,
  // The server returns at most this many, without saying whether more exist.
  resultLimit: 20,
  // Long enough to skip the keystrokes of a fast typist, short enough to feel
  // immediate.
  debounceMs: 120,
} as const;
