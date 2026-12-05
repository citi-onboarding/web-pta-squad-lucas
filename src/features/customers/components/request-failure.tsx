import { getFailureReason } from "@/shared/lib/get-failure-reason";

import { commonTexts } from "../lib/texts";

type RequestFailureProps = {
  // What could not be done.
  title: string;
  error: Error;
  // The HTTP status, when the server answered with one.
  status: number | undefined;
  onRetry: () => void;
};

// A failed search or card. The reason is chosen from the kind of failure only:
// server text is never displayed.
export function RequestFailure({
  title,
  error,
  status,
  onRetry,
}: RequestFailureProps) {
  if (status === 403) {
    return (
      <p className="mt-3" role="alert">
        {commonTexts.noAccess}
      </p>
    );
  }

  return (
    <div className="mt-3 text-red-800" role="alert">
      <p>{title}</p>
      {/* The same request would be refused again, so there is no retry. */}
      {status === 400 ? (
        <p>{commonTexts.refusedText}</p>
      ) : (
        <>
          <p>{getFailureReason(error)}</p>
          <button
            className="mt-2 rounded border border-current px-3 py-1 font-medium"
            onClick={onRetry}
            type="button"
          >
            {commonTexts.retry}
          </button>
        </>
      )}
    </div>
  );
}
