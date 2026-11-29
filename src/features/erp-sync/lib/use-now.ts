import { useEffect, useState } from "react";

const TICK_MS = 60_000;

// Current time as state, refreshed every minute, so render stays pure.
export function useNow() {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), TICK_MS);

    return () => clearInterval(id);
  }, []);

  return now;
}
