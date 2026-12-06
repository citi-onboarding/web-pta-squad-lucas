import { ApiError } from "@/shared/lib/api/errors";
import { getFailureReason } from "@/shared/lib/get-failure-reason";

import { failureTexts } from "../lib/tracked-order-texts";
import { button, failure as failureTone } from "./styles";

type RequestFailureProps = {
  // What could not be done.
  title: string;
  error: Error;
  onRetry: () => void;
  // A retry is in flight: the action stays, marked unavailable.
  retrying: boolean;
};

// A failed load. The reason is chosen from the kind of failure only: server
// text is never displayed. Copied from the customer search of S2-02 (design D7).
export function RequestFailure({
  title,
  error,
  onRetry,
  retrying,
}: RequestFailureProps) {
  const status = error instanceof ApiError ? error.status : undefined;

  if (status === 403) {
    return (
      <p className="mt-3" role="alert">
        {failureTexts.noAccess}
      </p>
    );
  }

  return (
    <div className={`mt-3 ${failureTone}`} role="alert">
      <p>{title}</p>
      {/* The same request would be refused again, so there is no retry. The
          shared reason for 400 is about signing in, so none is shown. */}
      {status === 400 ? null : (
        <>
          <p>{getFailureReason(error)}</p>
          {/* Not `disabled`, which would drop the focus. Activation is ignored
              meanwhile, so no second request is sent. */}
          <button
            aria-disabled={retrying || undefined}
            className={`${button} mt-2 aria-disabled:cursor-not-allowed aria-disabled:opacity-60`}
            onClick={retrying ? undefined : onRetry}
            type="button"
          >
            {failureTexts.retry}
          </button>
        </>
      )}
    </div>
  );
}
