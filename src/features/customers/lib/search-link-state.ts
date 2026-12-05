// Passed from a result to its card, so that the way back keeps the search.
export type SearchLinkState = {
  // The query string of the search, such as "?q=maracatu".
  search: string;
};
