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
      {blocker ? <p className="mt-4">{blocker}</p> : null}
      {failure ? (
        <p className="mt-4 text-red-800" role="alert">
          {failure}
        </p>
      ) : null}
      <button
        className="bg-foreground text-background mt-4 rounded-md px-4 py-2 font-medium disabled:opacity-50"
        disabled={!canOpen || isOpening}
        onClick={onOpen}
        type="button"
      >
        {isOpening ? "Abrindo…" : "Abrir na montagem"}
      </button>
    </>
  );
}
