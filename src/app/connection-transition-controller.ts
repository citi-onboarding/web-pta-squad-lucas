import { prefersReducedMotion } from "@/features/auth/lib/prefers-reduced-motion";
import type { ContactPoint } from "@/features/auth/types/scene";

import type { ConnectionTransition } from "./connection-transition-context";

// The longest a cover waits for the page under it (design D7).
const LIMIT_MS = 1_000;
const SIGN_OUT_FADE_MS = 250;

export type Cover = {
  id: number;
  kind: "flash" | "plain";
  point?: ContactPoint;
  state: "covering" | "fading";
  fadeMs: number;
  easing: string;
};

// Decides when the one cover appears, starts to fade and leaves.
export function createTransitionController(
  show: (cover: Cover | null) => void,
) {
  let cover: Cover | null = null;
  let isSignOut = false;
  let isRevealed = false;
  let hasReturn = false;
  let limit: number | undefined;
  let removal: number | undefined;
  let frame: number | undefined;
  let lastId = 0;

  const set = (next: Cover | null) => {
    cover = next;
    show(next);
  };
  const clear = () => {
    window.clearTimeout(limit);
    window.clearTimeout(removal);
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = undefined;
  };
  const fade = () => {
    clear();
    isRevealed = false;
    if (!cover) return;

    const isReduced = prefersReducedMotion();
    const fadeMs = isSignOut ? SIGN_OUT_FADE_MS : isReduced ? 400 : 330;
    const easing =
      isSignOut || isReduced ? "ease" : "cubic-bezier(0.2, 0.7, 0.2, 1)";

    set({ ...cover, state: "fading", fadeMs, easing });
    removal = window.setTimeout(() => set(null), fadeMs);
  };
  const appear = (kind: Cover["kind"], point?: ContactPoint) => {
    clear();
    isSignOut = false;
    isRevealed = false;
    lastId += 1;
    set({
      id: lastId,
      kind,
      point,
      state: "covering",
      fadeMs: 0,
      easing: "ease",
    });
    limit = window.setTimeout(fade, LIMIT_MS);
  };
  // From here the page under the cover may release it, within the limit.
  const awaitPage = () => {
    isRevealed = true;
    window.clearTimeout(limit);
    limit = window.setTimeout(fade, LIMIT_MS);
  };

  const transition: ConnectionTransition = {
    flash: (point) => appear("flash", point),
    reveal() {
      const isFlashing =
        cover?.kind === "flash" && cover.state === "covering" && !isRevealed;

      if (!isFlashing) appear("plain");
      awaitPage();
    },
    settle() {
      if (!isRevealed) return;

      isRevealed = false;
      frame = requestAnimationFrame(fade);
    },
    coverSignOut() {
      appear("plain");
      isSignOut = true;
      hasReturn = true;
      awaitPage();
    },
    isReturnPending: () => hasReturn,
    consumeReturn() {
      hasReturn = false;
    },
  };

  return { transition, dispose: clear };
}
