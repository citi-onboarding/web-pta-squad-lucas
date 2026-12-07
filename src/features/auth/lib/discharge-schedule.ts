const FIRST_BURST_SECONDS = 1.9;
// Anything later than this was missed while suspended. It is shorter than the
// shortest interval between bursts, so one call starts one burst at most.
const MAX_DELAY_SECONDS = 1;

// When the idle discharges start, in scene time (design D10).
export function createDischargeSchedule(random: () => number) {
  let nextBurst = FIRST_BURST_SECONDS;
  let waiting: number[] = [];

  return {
    // The number of discharges to start now.
    due(seconds: number, isBusy: boolean) {
      const interval = () => (isBusy ? 2.6 : 1.5) + random() * 3.2;

      if (seconds - nextBurst > MAX_DELAY_SECONDS) {
        nextBurst = seconds + interval();
      } else if (seconds >= nextBurst) {
        const size = 1 + Math.floor(random() * 2.6);

        for (let i = 0; i < size; i++) {
          waiting.push(nextBurst + i * (0.05 + random() * 0.08));
        }
        nextBurst += interval();
      }

      let starting = 0;

      waiting = waiting.filter((at) => {
        if (at > seconds) return true;
        if (seconds - at <= MAX_DELAY_SECONDS) starting += 1;

        return false;
      });

      return starting;
    },
  };
}
