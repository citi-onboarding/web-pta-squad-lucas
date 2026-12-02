import { clamp01, easeInOut, easeOut } from "./easing";

// The contract times of the connection, in milliseconds after the acceptance.
export const CONNECTION_MS = {
  contact: 350,
  reveal: 420,
  flash: 80,
  fade: 330,
};

// Where the plug and the camera are along the connection (design D5).
export function connectionPoseAt(elapsedMs: number) {
  return {
    // The share of the rest offsets that remains while the pins align.
    blend: 1 - easeOut(clamp01(elapsedMs / 100)),
    // From the rest place of the plug (0) to the connected one (1).
    insertion: easeInOut(clamp01((elapsedMs - 100) / 250)),
    // How far the camera has approached the socket.
    push: easeInOut(clamp01((elapsedMs - 80) / 300)),
  };
}

const PULL_BACK_MS = 1000;

// The same parts on the way back after sign-out, from connected to rest.
export function pullBackPoseAt(elapsedMs: number) {
  const u = clamp01(elapsedMs / PULL_BACK_MS);
  const remaining = 1 - easeInOut(u);

  return {
    // The rest offsets return over the last 60% of the way.
    blend: easeInOut(clamp01((u - 0.4) / 0.6)),
    insertion: remaining,
    push: remaining,
  };
}

// The sprite of the contact: it grows at once, then fades while still growing.
export function contactSparkAt(msSinceContact: number) {
  const u = msSinceContact / 1000;
  const isGrowing = u < 0.07;

  return {
    visible: u <= 0.35,
    scale: isGrowing ? 0.4 + (u / 0.07) * 5.2 : 5.6 + (u - 0.07) * 3,
    opacity: isGrowing ? 1 : Math.max(0, 1 - (u - 0.07) / 0.25),
  };
}
