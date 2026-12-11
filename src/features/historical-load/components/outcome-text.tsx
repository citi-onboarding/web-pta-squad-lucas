import { getOutcome } from "../lib/load-labels";
import type { OutcomeTone } from "../lib/load-labels";
import type { LoadOutcome } from "../types/load-report";

// Plain text: the word carries the meaning; color and weight only reinforce
// it, with no fill, border or rounding. The tokens are remapped by the dark
// theme.
const toneClasses: Record<OutcomeTone, string> = {
  warning: "text-warning font-semibold",
  neutral: "text-slate-600 font-medium",
  info: "text-brand-navy font-semibold",
};

export function OutcomeText({ outcome }: { outcome: LoadOutcome }) {
  const { label, tone } = getOutcome(outcome);

  return <span className={`shrink-0 ${toneClasses[tone]}`}>{label}</span>;
}
