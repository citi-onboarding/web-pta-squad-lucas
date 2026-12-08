import { formatCents } from "../lib/format";
import { useAnimatedNumber } from "../lib/use-animated-number";

// An amount that eases to its new value. Assistive technology reads only the
// real value, so the frames in between are never announced.
export function AnimatedCents({ cents }: { cents: number }) {
  const shown = useAnimatedNumber(cents);

  return (
    <>
      <span aria-hidden="true">{formatCents(shown)}</span>
      <span className="sr-only">{formatCents(cents)}</span>
    </>
  );
}
