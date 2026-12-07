import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createTransitionController } from "./connection-transition-controller";
import type { Cover } from "./connection-transition-controller";

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function build() {
  const shown: (Cover | null)[] = [];
  const { transition } = createTransitionController((cover) =>
    shown.push(cover),
  );

  return { transition, current: () => shown.at(-1) ?? null };
}

describe("cover of the return after sign-out", () => {
  it("resolves only once the page is hidden", async () => {
    const { transition } = build();
    let isCovered = false;

    void Promise.resolve(transition.coverSignOut()).then(() => {
      isCovered = true;
    });
    await vi.advanceTimersByTimeAsync(339);
    expect(isCovered).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(isCovered).toBe(true);
  });

  it("ignores a page that settles before it is hidden", async () => {
    const { transition, current } = build();

    void transition.coverSignOut();
    transition.settle();
    await vi.advanceTimersByTimeAsync(1_000);

    expect(current()?.state).toBe("covering");
  });

  it("waits for the picture no longer than 6,000 ms", async () => {
    const { transition, current } = build();

    void transition.coverSignOut();
    await vi.advanceTimersByTimeAsync(340 + 5_990);
    expect(current()).toMatchObject({ kind: "dark", state: "covering" });
    await vi.advanceTimersByTimeAsync(20);
    expect(current()).toMatchObject({ state: "fading", fadeMs: 600 });
    await vi.advanceTimersByTimeAsync(600);
    expect(current()).toBeNull();
  });
});
