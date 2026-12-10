import { getOutcome } from "../lib/load-labels";
import type { OutcomeTone } from "../lib/load-labels";
import type { LoadOutcome } from "../types/load-report";

// The word carries the meaning; the color only reinforces it. The amber,
// slate and highlight tokens are remapped by the dark theme.
const toneClasses: Record<OutcomeTone, string> = {
  warning: "border-amber-200 bg-amber-50 text-amber-900",
  neutral: "border-slate-300 bg-slate-100 text-slate-600",
  info: "border-highlight-line bg-highlight text-ink-soft",
};

export function OutcomeTag({ outcome }: { outcome: LoadOutcome }) {
  const { label, tone } = getOutcome(outcome);

  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-xs font-semibold ${toneClasses[tone]}`}
    >
      {label}
    </span>
  );
}
