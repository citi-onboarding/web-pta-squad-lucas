// Parts sized by the real counts, with no minimum width. The totals and the
// share carry the meaning in text, so the bar is hidden from assistive
// technology.
export function LoadBar({
  loaded,
  discarded,
  pending,
}: {
  loaded: number;
  discarded: number;
  pending: number;
}) {
  const segment = "h-full basis-0";

  return (
    <div
      aria-hidden="true"
      className="bg-surface-track mt-4 flex h-3 overflow-hidden rounded-full"
    >
      <span
        className={`${segment} bg-brand-navy`}
        data-segment="loaded"
        style={{ flexGrow: loaded }}
      />
      <span
        className={`${segment} bg-slate-400`}
        data-segment="discarded"
        style={{ flexGrow: discarded }}
      />
      <span
        className={`${segment} bg-brand-amber`}
        data-segment="pending"
        style={{ flexGrow: pending }}
      />
    </div>
  );
}
