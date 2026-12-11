import { ArrowRightIcon } from "./proposal-icons";
import { errorBox, saveButton, unavailableButton } from "./proposal-styles";

type Props = {
  canOpen: boolean;
  blocker: string | null;
  isOpening: boolean;
  failure: string | null;
  onOpen: () => void;
};

// The end of the order draft: the first missing condition, the failure, and
// "Abrir na montagem" in the look of "Salvar contrato", at the bottom right of
// the window while the draft is on screen.
export function OpenDraftButton({
  canOpen,
  blocker,
  isOpening,
  failure,
  onOpen,
}: Props) {
  return (
    <>
      {blocker ? (
        <p className="text-ink-soft mt-1 text-right text-sm">{blocker}</p>
      ) : null}
      {failure ? (
        <p className={`${errorBox} mt-3.5 text-sm font-medium`} role="alert">
          {failure}
        </p>
      ) : null}
      <div className="pointer-events-none sticky bottom-3 z-5 mt-2 flex justify-end">
        <button
          aria-busy={isOpening || undefined}
          className={`${saveButton} ${isOpening ? "cursor-progress opacity-75" : unavailableButton}`}
          disabled={!canOpen || isOpening}
          onClick={onOpen}
          type="button"
        >
          {/* The mark turns until the requests settle, and stands still with reduced motion. */}
          {isOpening ? (
            <span
              aria-hidden="true"
              className="border-proposal-on-amber motion-safe:animate-proposal-spin size-4 shrink-0 rounded-full border-2 border-t-transparent"
            />
          ) : (
            <ArrowRightIcon />
          )}
          {isOpening ? "Abrindo…" : "Abrir na montagem"}
        </button>
      </div>
    </>
  );
}
