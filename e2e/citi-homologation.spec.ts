import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

const PANEL_ORIGIN = "https://painel-citi-production.up.railway.app";
const VALID_TOKEN = "abcdefghij_klmnop-123456";

// Simulated panel and API: nothing reaches the real panel or a backend.
async function mockPanelAndApi(page: Page, scriptStatus = 200) {
  const panelRequests: string[] = [];

  await page.route(`${PANEL_ORIGIN}/**`, async (route) => {
    panelRequests.push(route.request().url());
    await (scriptStatus === 200
      ? route.fulfill({
          contentType: "text/javascript",
          body: "window.__citiPanelLoaded = (window.__citiPanelLoaded ?? 0) + 1;",
        })
      : route.fulfill({ status: scriptStatus, body: "" }));
  });

  await page.route("**/api/v1/**", async (route) => {
    const headers = {
      "access-control-allow-origin": new URL(page.url()).origin,
      "access-control-allow-credentials": "true",
      "access-control-allow-headers": "content-type",
    };
    await route.fulfill({
      status: 401,
      headers,
      json: { title: "Unauthorized", status: 401 },
    });
  });

  return panelRequests;
}

const signInHeading = (page: Page) =>
  page.getByRole("heading", { name: "Bem-vindo(a) de volta" });

const panelRuns = (page: Page) =>
  page.evaluate(
    () =>
      (window as unknown as { __citiPanelLoaded?: number }).__citiPanelLoaded ??
      0,
  );

test("a normal visit does not load the homologation panel", async ({
  page,
}) => {
  const panelRequests = await mockPanelAndApi(page);

  await page.goto("/");
  await expect(signInHeading(page)).toBeVisible();

  expect(panelRequests).toEqual([]);
});

test("the panel link loads the homologation panel once", async ({ page }) => {
  const panelRequests = await mockPanelAndApi(page);

  await page.goto(`/#citi=${VALID_TOKEN}`);
  await expect(signInHeading(page)).toBeVisible();

  await expect.poll(() => panelRuns(page)).toBe(1);
  expect(panelRequests).toEqual([`${PANEL_ORIGIN}/homologa/v1.js`]);
});

test("a stored token loads the panel after a reload", async ({ page }) => {
  const panelRequests = await mockPanelAndApi(page);
  await page.addInitScript((token) => {
    sessionStorage.setItem("citi-hom:token", token);
  }, VALID_TOKEN);

  await page.goto("/");
  await expect(signInHeading(page)).toBeVisible();

  await expect.poll(() => panelRuns(page)).toBe(1);
  expect(panelRequests).toEqual([`${PANEL_ORIGIN}/homologa/v1.js`]);
});

test("an invalid token does not load the panel", async ({ page }) => {
  const panelRequests = await mockPanelAndApi(page);

  await page.goto("/#citi=abc");
  await expect(signInHeading(page)).toBeVisible();

  expect(panelRequests).toEqual([]);
});

test("a panel that fails to load leaves the portal working", async ({
  page,
}) => {
  const panelRequests = await mockPanelAndApi(page, 404);

  await page.goto(`/#citi=${VALID_TOKEN}`);

  await expect(signInHeading(page)).toBeVisible();
  await expect.poll(() => panelRequests.length).toBe(1);
});
