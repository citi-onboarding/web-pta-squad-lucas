import { getFailureReason } from "@/shared/lib/get-failure-reason";

import { commonTexts } from "../lib/texts";

type RequestFailureProps = {
  // What could not be done.
  title: string;
  error: Error;
  // The HTTP status, when the server answered with one.
  status: number | undefined;
  onRetry: () => void;
  // A retry is in flight: the action stays, marked unavailable.
  retrying: boolean;
};

// A failed search or card. The reason is chosen from the kind of failure only:
// server text is never displayed.
export function RequestFailure({
  title,
  error,
  status,
  onRetry,
  retrying,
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
          {/* Not `disabled`, which would drop the focus. Activation is ignored
              meanwhile: with earlier data, a second request would cancel the
              first. */}
          <button
            aria-disabled={retrying || undefined}
            className="mt-2 rounded border border-current px-3 py-1 font-medium aria-disabled:cursor-not-allowed aria-disabled:opacity-60"
            onClick={retrying ? undefined : onRetry}
            type="button"
          >
            {commonTexts.retry}
          </button>
        </>
      )}
    </div>
  );
}
