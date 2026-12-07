import { afterEach, describe, expect, it, vi } from "vitest";

import { createTransitionController } from "./connection-transition-controller";

describe("sign-in entrance", () => {
  afterEach(() => vi.useRealTimers());

  it("makes a successful sign-in available for one frame only", () => {
    const { transition: controller, dispose } = createTransitionController(
      () => {},
    );
    const transition: typeof controller & {
      isEntryPending?: () => boolean;
      consumeEntry?: () => void;
    } = controller;
    try {
      expect(transition.isEntryPending?.()).toBe(false);
      transition.reveal();
      expect(transition.isEntryPending?.()).toBe(true);
      transition.consumeEntry?.();
      expect(transition.isEntryPending?.()).toBe(false);
    } finally {
      dispose();
    }
  });

  it("expires an entrance that has waited ten seconds", () => {
    vi.useFakeTimers({ toFake: ["performance", "setTimeout", "clearTimeout"] });
    const { transition: controller, dispose } = createTransitionController(
      () => {},
    );
    const transition: typeof controller & {
      isEntryPending?: () => boolean;
      consumeEntry?: () => void;
    } = controller;
    try {
      transition.reveal();
      vi.advanceTimersByTime(9999);
      expect(transition.isEntryPending?.()).toBe(true);
      vi.advanceTimersByTime(1);
      expect(transition.isEntryPending?.()).toBe(false);
    } finally {
      dispose();
    }
  });
});
