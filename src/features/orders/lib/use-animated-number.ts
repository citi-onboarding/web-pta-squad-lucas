import { useEffect, useRef, useState } from "react";

const reducedMotion = "(prefers-reduced-motion: reduce)";

// Eases a displayed amount toward the latest value, from wherever it is now.
// It only decorates: the real value is always the one passed in.
export function useAnimatedNumber(target: number, durationMs = 180) {
  const [shown, setShown] = useState(target);
  const current = useRef(target);

  const calm = window.matchMedia?.(reducedMotion).matches ?? false;

  useEffect(() => {
    if (calm || current.current === target) return;

    const from = current.current;
    const start = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const eased = 1 - (1 - progress) ** 3;

      current.current = from + (target - from) * eased;
      setShown(current.current);

      if (progress < 1) {
        frame = requestAnimationFrame(step);
      }
    };

    frame = requestAnimationFrame(step);

    return () => cancelAnimationFrame(frame);
  }, [target, durationMs, calm]);

  // Without motion the real value is shown at once.
  return calm ? target : Math.round(shown);
}
