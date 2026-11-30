import { CONNECTION_MS } from "./connection-timeline";

type Clock = {
  now: () => number;
  setTimeout: (run: () => void, ms: number) => unknown;
  clearTimeout: (handle: unknown) => void;
};

// The globals are read at call time.
const browserClock: Clock = {
  now: () => performance.now(),
  setTimeout: (run, ms) => window.setTimeout(run, ms),
  clearTimeout: (handle) => window.clearTimeout(handle as number),
};

type ConnectionEvents = {
  onContact: () => void;
  onReveal: () => void;
};

// Moves the sequence with timers, outside the render loop: the destination is
// reached even if nothing is drawn (design D5).
export function startConnectionClock(
  { onContact, onReveal }: ConnectionEvents,
  clock: Clock = browserClock,
) {
  const startedAt = clock.now();
  const timers = [
    clock.setTimeout(onContact, CONNECTION_MS.contact),
    clock.setTimeout(onReveal, CONNECTION_MS.reveal),
  ];

  return {
    startedAt,
    cancel: () => timers.forEach((timer) => clock.clearTimeout(timer)),
  };
}
