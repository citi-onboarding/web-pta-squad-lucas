import { formatErpTime } from "../lib/format-erp-time";
import { refreshTexts } from "../lib/texts";
import type { CustomerCard } from "../types/customer";

export type RefreshState = {
  pending: boolean;
  // The outcome of the last refresh, when it failed.
  message: string | null;
  onRefresh: () => void;
};

type ErpRefreshBarProps = {
  erpRefreshedAt: CustomerCard["erpRefreshedAt"];
  refresh: RefreshState;
};

// When the ERP data of the card was read, and the action that reads them again.
export function ErpRefreshBar({ erpRefreshedAt, refresh }: ErpRefreshBarProps) {
  const { pending, message, onRefresh } = refresh;

  return (
    <section
      aria-label={refreshTexts.region}
      className="border-border-default bg-surface-card flex flex-wrap items-center justify-between gap-x-5 gap-y-3 rounded-lg border px-5 py-3"
    >
      <div className="min-w-0 flex-[1_1_16rem]">
        <p className="text-text-secondary text-sm">
          {erpRefreshedAt
            ? refreshTexts.readAt(formatErpTime(erpRefreshedAt))
            : refreshTexts.noTime}
        </p>
        {/* Always on screen, so that a text added to it is announced. */}
        <p
          className="text-text-primary mt-1 text-sm break-words empty:hidden"
          role="status"
        >
          {message}
        </p>
      </div>
      {/* Not `disabled`, which would drop the focus. Activation is ignored
          meanwhile, so that a second request is never sent. */}
      <button
        aria-disabled={pending || undefined}
        className="border-border-default text-brand-navy hover:bg-surface-hover focus-visible:outline-brand-navy inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 aria-disabled:cursor-not-allowed aria-disabled:opacity-60 motion-reduce:transition-none"
        onClick={pending ? undefined : onRefresh}
        type="button"
      >
        {/* The spinner turns until the answer arrives. */}
        {pending ? (
          <span
            aria-hidden="true"
            className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none"
          />
        ) : null}
        {pending ? refreshTexts.pending : refreshTexts.action}
      </button>
    </section>
  );
}
