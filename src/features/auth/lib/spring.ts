// The springs integrate in fixed steps, so that the same elapsed time gives the
// same motion at any frame rate (design D10).
const STEP_SECONDS = 1 / 120;
// These springs settle well within this: the rest of a longer gap is dropped.
const MAX_ELAPSED_SECONDS = 1;
// Keeps rounding from postponing a step that is due.
const TOLERANCE = 1e-9;

// One axis, integrated with semi-implicit Euler.
export function createSpring(
  stiffness: number,
  damping: number,
  position: number,
) {
  let value = position;
  let velocity = 0;
  let pending = 0;

  return {
    advance(target: number, elapsedSeconds: number) {
      pending += Math.min(elapsedSeconds, MAX_ELAPSED_SECONDS);

      while (pending >= STEP_SECONDS - TOLERANCE) {
        velocity +=
          ((target - value) * stiffness - velocity * damping) * STEP_SECONDS;
        value += velocity * STEP_SECONDS;
        pending -= STEP_SECONDS;
      }

      return value;
    },
  };
}
