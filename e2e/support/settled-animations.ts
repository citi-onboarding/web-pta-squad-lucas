import type { Page } from "@playwright/test";

// Accessibility and layout checks must read the page at rest: an entrance
// animation still fading in reports a lower contrast, and a transform still
// applied changes which box contains absolutely positioned descendants.
// Infinite animations, such as spinners, never settle and are left running.
export async function waitForSettledAnimations(page: Page) {
  await page.waitForFunction(() =>
    document
      .getAnimations()
      .every(
        (animation) =>
          animation.effect?.getTiming().iterations === Infinity ||
          animation.playState === "finished",
      ),
  );
}
