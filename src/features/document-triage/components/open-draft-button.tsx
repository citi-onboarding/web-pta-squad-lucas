import { reviewFailureBox, reviewMuted } from "./review-styles";

type Props = {
  canOpen: boolean;
  blocker: string | null;
  isOpening: boolean;
  failure: string | null;
  onOpen: () => void;
};

export function OpenDraftButton({
  canOpen,
  blocker,
  isOpening,
  failure,
  onOpen,
}: Props) {
  return (
    <>
      {blocker ? <p className={`${reviewMuted} mt-4`}>{blocker}</p> : null}
      {failure ? (
        <p className={`${reviewFailureBox} mt-3`} role="alert">
          {failure}
        </p>
      ) : null}
      <button
        aria-busy={isOpening || undefined}
        className="bg-action hover:bg-action-hover disabled:bg-surface-track disabled:text-text-muted mt-4 inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium text-white motion-safe:transition-colors motion-reduce:transition-none"
        disabled={!canOpen || isOpening}
        onClick={onOpen}
        type="button"
      >
        {/* The spinner turns until the requests settle, and stands still with reduced motion. */}
        {isOpening ? (
          <span
            aria-hidden="true"
            className="size-4 shrink-0 rounded-full border-2 border-white/30 border-t-white motion-safe:animate-spin motion-reduce:animate-none"
          />
        ) : null}
        {isOpening ? "Abrindo…" : "Abrir na montagem"}
      </button>
    </>
  );
}
