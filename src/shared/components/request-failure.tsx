import { ApiError } from "@/shared/lib/api/errors";
import { getFailureReason } from "@/shared/lib/get-failure-reason";

type RequestFailureProps = {
  // What could not be done.
  title: string;
  error: Error;
  onRetry: () => void;
  // A retry is in flight: the action stays, marked unavailable.
  retrying: boolean;
  // Shown for a refused request (400); without it, no reason is shown.
  refusedText?: string;
  // The look of each screen that uses it.
  className: string;
  buttonClassName: string;
  // The look of the no-access notice; without it, the plain default.
  noAccessClassName?: string;
};

// A failed request. The reason is chosen from the kind of failure only: server
// text is never displayed.
export function RequestFailure({
  title,
  error,
  onRetry,
  retrying,
  refusedText,
  className,
  buttonClassName,
  noAccessClassName = "mt-3",
}: RequestFailureProps) {
  const status = error instanceof ApiError ? error.status : undefined;

  if (status === 403) {
    return (
      <p className={noAccessClassName} role="alert">
        Você não tem acesso a esta página
      </p>
    );
  }

  return (
    <div className={`mt-3 ${className}`} role="alert">
      <p>{title}</p>
      {/* The same request would be refused again, so there is no retry. */}
      {status === 400 ? (
        refusedText ? (
          <p>{refusedText}</p>
        ) : null
      ) : (
        <>
          <p>{getFailureReason(error)}</p>
          {/* Not `disabled`, which would drop the focus. Activation is ignored
              meanwhile: with earlier data, a second request would cancel the
              first. */}
          <button
            aria-disabled={retrying || undefined}
            className={`${buttonClassName} mt-2 aria-disabled:cursor-not-allowed aria-disabled:opacity-60`}
            onClick={retrying ? undefined : onRetry}
            type="button"
          >
            {/* The spinner turns until the retry settles. */}
            {retrying ? (
              <span
                aria-hidden="true"
                className="mr-2 inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent align-[-2px] motion-reduce:animate-none"
              />
            ) : null}
            Tentar novamente
          </button>
        </>
      )}
    </div>
  );
}
