// Motion at rest as functions of real time, with the prototype's constants.
const clamp01 = (u: number) => Math.max(0, Math.min(1, u));
const easeOut = (u: number) => 1 - (1 - u) ** 3;
const easeInOut = (u: number) =>
  u < 0.5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2;

// Exact exponential approach: any split of the elapsed time ends the same.
export function approach(
  current: number,
  target: number,
  rate: number,
  elapsedSeconds: number,
) {
  return target + (current - target) * Math.exp(-rate * elapsedSeconds);
}

// The floating calms down while a sign-in is pending.
export function calmFloat(
  amplitude: number,
  isBusy: boolean,
  elapsedSeconds: number,
) {
  return approach(amplitude, isBusy ? 0.28 : 1, 3, elapsedSeconds);
}

// The plug at rest, slightly misaligned. `x` is an offset from its rest place.
export function floatPose(seconds: number, amplitude: number) {
  const wave = (value: number, size: number) =>
    Math.sin(value) * size * amplitude;

  return {
    x: wave(seconds * 0.5, 0.02),
    y: 0.07 + wave(seconds * 0.8, 0.04) + wave(seconds * 1.7 + 1, 0.012),
    yaw: -0.035 + wave(seconds * 0.45 + 2, 0.014),
    roll: 0.025 + wave(seconds * 0.6, 0.011),
  };
}

// Progress of the introduction: the camera arrives and the amber lines light up.
export function introAt(seconds: number) {
  return {
    camera: easeOut(clamp01((seconds - 0.1) / 1.9)),
    lights: easeInOut(clamp01((seconds - 0.3) / 0.9)),
  };
}
