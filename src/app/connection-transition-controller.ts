import { prefersReducedMotion } from "@/features/auth/lib/prefers-reduced-motion";
import type { ContactPoint } from "@/features/auth/types/scene";

import type { ConnectionTransition } from "./connection-transition-context";

// The longest a cover waits for the page under it. After "Sair" it waits for
// the first 3D picture, which takes longer than a page.
const LIMIT_MS = 1_000;
const SIGN_OUT_LIMIT_MS = 6_000;
// A sign-in that never reached the frame must not energize a later visit.
const ENTRY_LIFETIME_MS = 10_000;

export type Cover = {
  id: number;
  kind: "flash" | "plain" | "dark";
  point?: ContactPoint;
  state: "covering" | "fading";
  // How long the dark cover takes to hide the page.
  enterMs: number;
  fadeMs: number;
  easing: string;
};

// Decides when the one cover appears, starts to fade and leaves.
export function createTransitionController(
  show: (cover: Cover | null) => void,
) {
  let cover: Cover | null = null;
  let isRevealed = false;
  let hasReturn = false;
  // When the contact of a successful sign-in happened, until the frame uses it.
  let entryAt: number | undefined;
  let limit: number | undefined;
  let entering: number | undefined;
  let removal: number | undefined;
  let frame: number | undefined;
  let lastId = 0;

  const set = (next: Cover | null) => {
    cover = next;
    show(next);
  };
  const clear = () => {
    window.clearTimeout(limit);
    window.clearTimeout(entering);
    window.clearTimeout(removal);
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = undefined;
  };
  const fade = () => {
    clear();
    isRevealed = false;
    if (!cover) return;

    const isDark = cover.kind === "dark";
    const isReduced = prefersReducedMotion();
    const fadeMs = isDark ? (isReduced ? 300 : 600) : isReduced ? 400 : 330;
    // The dark cover takes its curve from the style sheet.
    const easing = isReduced ? "ease" : "cubic-bezier(0.2, 0.7, 0.2, 1)";

    set({ ...cover, state: "fading", fadeMs, easing });
    removal = window.setTimeout(() => set(null), fadeMs);
  };
  const appear = (kind: Cover["kind"], point?: ContactPoint, enterMs = 0) => {
    clear();
    isRevealed = false;
    lastId += 1;
    set({
      id: lastId,
      kind,
      point,
      state: "covering",
      enterMs,
      fadeMs: 0,
      easing: "ease",
    });
    limit = window.setTimeout(fade, LIMIT_MS + enterMs);
  };
  // From here the page under the cover may release it, within the limit.
  const awaitPage = (limitMs = LIMIT_MS) => {
    isRevealed = true;
    window.clearTimeout(limit);
    limit = window.setTimeout(fade, limitMs);
  };

  const transition: ConnectionTransition = {
    flash: (point) => appear("flash", point),
    reveal() {
      // Every sign-in that succeeds ends here, with or without the 3D contact.
      entryAt = performance.now();

      const isFlashing =
        cover?.kind === "flash" && cover.state === "covering" && !isRevealed;

      if (!isFlashing) appear("plain");
      awaitPage();
    },
    settle() {
      if (!isRevealed) return;

      isRevealed = false;
      // After "Sair", two frames, so that the 3D picture has been painted.
      const isDark = cover?.kind === "dark";

      frame = requestAnimationFrame(() => {
        if (isDark) frame = requestAnimationFrame(fade);
        else fade();
      });
    },
    coverSignOut() {
      const enterMs = prefersReducedMotion() ? 180 : 340;

      hasReturn = true;
      appear("dark", undefined, enterMs);

      // Resolves once the cover hides the page completely.
      return new Promise<void>((resolve) => {
        entering = window.setTimeout(() => {
          awaitPage(SIGN_OUT_LIMIT_MS);
          resolve();
        }, enterMs);
      });
    },
    isReturnPending: () => hasReturn,
    isEntryPending: () =>
      entryAt !== undefined && performance.now() - entryAt < ENTRY_LIFETIME_MS,
    consumeEntry() {
      entryAt = undefined;
    },
    consumeReturn() {
      hasReturn = false;
    },
  };

  return { transition, dispose: clear };
}
