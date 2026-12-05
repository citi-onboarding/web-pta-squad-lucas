import { getFailureReason } from "@/shared/lib/get-failure-reason";

import { searchTexts } from "../lib/texts";

type SearchFailureProps = {
  error: Error;
  // The HTTP status, when the server answered with one.
  status: number | undefined;
  onRetry: () => void;
};

// Chosen from the kind of failure only. Server text is never displayed.
export function SearchFailure({ error, status, onRetry }: SearchFailureProps) {
  if (status === 403) {
    return (
      <p className="mt-3" role="alert">
        {searchTexts.noAccess}
      </p>
    );
  }

  return (
    <div className="mt-3 text-red-800" role="alert">
      <p>{searchTexts.failed}</p>
      {/* The same text would be refused again, so there is no retry. */}
      {status === 400 ? (
        <p>{searchTexts.refusedText}</p>
      ) : (
        <>
          <p>{getFailureReason(error)}</p>
          <button
            className="mt-2 rounded border border-current px-3 py-1 font-medium"
            onClick={onRetry}
            type="button"
          >
            {searchTexts.retry}
          </button>
        </>
      )}
    </div>
  );
}
