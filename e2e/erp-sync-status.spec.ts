import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

async function stubStatus(page: Page, body: unknown) {
  await page.route("**/api/v1/sync/status", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      headers: { "access-control-allow-origin": "*" },
      body: JSON.stringify(body),
    }),
  );
}

const SYNCED = {
  lastSuccessfulSyncAt: "2026-11-27T17:05:00.000Z",
  running: false,
  erpAvailable: true,
};

test("shows the sync status on the home page without accessibility violations", async ({
  page,
}) => {
  await stubStatus(page, SYNCED);
  await page.goto("/");

  await expect(page.getByRole("status")).toHaveText(
    "Sincronizado com o ERP em 27/11/2026 14:05",
  );

  const accessibility = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();

  expect(accessibility.violations).toEqual([]);
});

test("shows the sync status on the not-found route", async ({ page }) => {
  await stubStatus(page, SYNCED);
  await page.goto("/missing-route");

  await expect(page.getByRole("status")).toContainText(
    "Sincronizado com o ERP em 27/11/2026 14:05",
  );
});

test("does not add a scroll below the badge on a short page", async ({
  page,
}) => {
  await stubStatus(page, SYNCED);
  await page.goto("/missing-route");
  await expect(page.getByRole("status")).toContainText("Sincronizado");

  const overflow = await page.evaluate(
    () => document.documentElement.scrollHeight - window.innerHeight,
  );

  expect(overflow).toBeLessThanOrEqual(0);
});

test("shows the outage message when the ERP is down", async ({ page }) => {
  await stubStatus(page, { ...SYNCED, erpAvailable: false });
  await page.goto("/");

  await expect(page.getByRole("status")).toContainText(
    /ERP fora do ar · dados de (\d{2}:\d{2}|\d{2}\/\d{2}\/\d{4} \d{2}:\d{2})/,
  );
});
