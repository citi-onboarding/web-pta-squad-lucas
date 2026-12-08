import { expect } from "@playwright/test";
import type { Page } from "@playwright/test";

export const appearances = ["light", "dark"] as const;
export type Appearance = (typeof appearances)[number];

// The portal ignores the system preference (ADR-0007): the dark appearance is
// the stored choice of the "Modo escuro" switch, read before the first paint.
export async function chooseAppearance(page: Page, appearance: Appearance) {
  if (appearance === "light") return;

  await page.addInitScript(() => {
    localStorage.setItem("distrilux.theme", "dark");
  });
}

// Proves that a scan labelled dark really ran on the dark appearance.
export async function expectAppearance(page: Page, appearance: Appearance) {
  if (appearance === "dark") {
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  } else {
    await expect(page.locator("html")).not.toHaveAttribute(
      "data-theme",
      "dark",
    );
  }
}
