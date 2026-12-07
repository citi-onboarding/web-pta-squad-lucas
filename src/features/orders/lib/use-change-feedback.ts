import { useEffect, useRef, useState } from "react";

// What changed in a value, for a moment after it changes. The first value is
// not a change, and a new change replaces the previous one.
export function useChangeFeedback(value: number, holdMs: number) {
  const previous = useRef(value);
  const [change, setChange] = useState<number | null>(null);

  useEffect(() => {
    if (previous.current === value) return;

    const difference = value - previous.current;

    previous.current = value;
    setChange(difference);

    const timer = window.setTimeout(() => setChange(null), holdMs);

    return () => window.clearTimeout(timer);
  }, [value, holdMs]);

  return change;
}
