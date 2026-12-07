import { useState } from "react";

// While another check runs, the failure that came before stays on screen, so
// that retrying does not blank the page and the card does not jump.
export function useRetainedFailure(error: Error | null, isFetching: boolean) {
  const [last, setLast] = useState<Error | null>(null);

  // Adjusted while rendering, which React allows for state of this component.
  if (error && error !== last) {
    setLast(error);
  } else if (!error && !isFetching && last) {
    setLast(null);
  }

  return error ?? (isFetching ? last : null);
}
