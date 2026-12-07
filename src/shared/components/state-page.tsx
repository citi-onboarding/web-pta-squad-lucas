import { useEffect, useState } from "react";
import type { ReactNode } from "react";

type StatePageProps = {
  // The wordmark, given by the caller because shared code knows no feature.
  logo: ReactNode;
  icon: ReactNode;
  title: string;
  description: string;
  action?: {
    label: string;
    onClick: () => void;
    // Disables the action and shows a spinner in place of its icon.
    pending?: boolean;
  };
};

// The arrows turn while the action runs and stop upright at the end of a turn.
function RefreshIcon({
  spinning,
  onTurnEnd,
}: {
  spinning: boolean;
  onTurnEnd: () => void;
}) {
  return (
    <svg
      aria-hidden="true"
      className={`text-brand-amber size-4 shrink-0 ${spinning ? "animate-spin motion-reduce:animate-none" : ""}`}
      onAnimationIteration={onTurnEnd}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.75"
      viewBox="0 0 24 24"
    >
      <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8M21 3v5h-5M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16M8 16H3v5" />
    </svg>
  );
}

// A whole-page state, outside the shell: the navy frame of the workspace, a
// card in the middle and nothing that depends on a session.
export function StatePage({
  logo,
  icon,
  title,
  description,
  action,
}: StatePageProps) {
  // Set by a click, so that even an answer that comes at once gets a full turn.
  const [turning, setTurning] = useState(false);
  const isPending = action?.pending ?? false;

  // Without motion no turn ends, so the flag must not wait for one.
  useEffect(() => {
    if (!turning || isPending) return;
    const timer = setTimeout(() => setTurning(false), 2500);
    return () => clearTimeout(timer);
  }, [turning, isPending]);

  return (
    <div className="bg-brand-navy min-h-dvh p-2">
      <main className="bg-surface-page relative flex min-h-[calc(100dvh-1rem)] items-center justify-center rounded-xl px-4 py-24">
        <div className="text-brand-navy absolute top-6 left-8 [&_.accent]:fill-(--color-brand-amber) [&_svg]:block [&_svg]:h-[18px] [&_svg]:w-[140px]">
          {logo}
        </div>

        <div className="border-border-default bg-surface-card w-full max-w-130 overflow-hidden rounded-lg border">
          <div aria-hidden="true" className="bg-brand-navy h-1" />
          <div className="px-10 py-10">
            <div aria-hidden="true">{icon}</div>
            <div role="alert">
              <h1 className="text-brand-navy mt-6 text-2xl font-semibold tracking-tight">
                {title}
              </h1>
              <p className="text-text-secondary mt-3 text-base leading-relaxed">
                {description}
              </p>
            </div>
            {action ? (
              <>
                <button
                  aria-busy={action.pending}
                  className="bg-brand-navy hover:bg-surface-institutional focus-visible:outline-brand-navy mt-8 inline-flex h-11 items-center gap-2 rounded-md px-5 text-sm font-medium text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-default disabled:opacity-80 motion-reduce:transition-none"
                  disabled={action.pending}
                  onClick={() => {
                    setTurning(true);
                    action.onClick();
                  }}
                  type="button"
                >
                  <RefreshIcon
                    onTurnEnd={() => {
                      if (!isPending) setTurning(false);
                    }}
                    spinning={turning || isPending}
                  />
                  {action.label}
                </button>
                <p className="sr-only" role="status">
                  {action.pending ? "Verificando…" : null}
                </p>
              </>
            ) : null}
          </div>
        </div>
      </main>
    </div>
  );
}
