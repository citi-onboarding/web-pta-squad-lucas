import { useState } from "react";

type FailingQuery = {
  error: Error | null;
  isSuccess: boolean;
  isFetching: boolean;
};

// The failure to keep on screen for one subject (a set of filters). A retry
// clears the query's own error, which would remove the failure block and the
// focus inside it, so the last failure stays until an answer replaces it.
// Copied from the customer search of S2-02 (design D7).
export function useKeptFailure(
  subject: string,
  { error, isSuccess, isFetching }: FailingQuery,
) {
  const [kept, setKept] = useState<{ subject: string; error: Error } | null>(
    null,
  );

  if (error && (kept?.error !== error || kept.subject !== subject)) {
    setKept({ subject, error });
  } else if (kept && (kept.subject !== subject || isSuccess)) {
    setKept(null);
  }

  const failure =
    error ?? (!isSuccess && kept?.subject === subject ? kept.error : null);

  return { failure, retrying: failure !== null && isFetching };
}
