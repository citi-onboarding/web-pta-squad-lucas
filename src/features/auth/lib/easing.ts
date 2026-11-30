// The curves of the prototype.
export const clamp01 = (u: number) => Math.max(0, Math.min(1, u));
export const easeOut = (u: number) => 1 - (1 - u) ** 3;
export const easeInOut = (u: number) =>
  u < 0.5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2;
