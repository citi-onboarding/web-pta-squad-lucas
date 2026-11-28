import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

const TOKEN = "e2e-admin-token";
const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, accept, content-type",
};

async function stubApi(page: Page) {
  await page.route("**/api/v1/sync/status", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      headers: CORS,
      body: JSON.stringify({
        lastSuccessfulSyncAt: "2026-11-27T17:05:00.000Z",
        running: false,
        erpAvailable: true,
      }),
    }),
  );
  await page.route("**/api/v1/sync/runs", (route) => {
    const authorized =
      route.request().headers()["authorization"] === `Bearer ${TOKEN}`;

    return route.fulfill({
      status: authorized ? 200 : 401,
      contentType: "application/json",
      headers: CORS,
      body: JSON.stringify(
        authorized
          ? [
              {
                id: "run-1",
                kind: "MANUAL",
                startedAt: "2026-11-27T17:05:00.000Z",
                finishedAt: "2026-11-27T17:06:00.000Z",
                result: "RATE_LIMITED",
                recordsRead: 120,
                recordsChanged: 7,
                errorDetail: null,
              },
            ]
          : { message: "unauthorized" },
      ),
    });
  });
}

test("asks for the admin token, lists the runs, and forgets the token on reload", async ({
  page,
}) => {
  await stubApi(page);
  await page.goto("/admin/erp-sync");

  await expect(
    page.getByRole("heading", { level: 1, name: "Sincronização com o ERP" }),
  ).toBeVisible();

  const withField = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(withField.violations).toEqual([]);

  await page.getByLabel("Token de administrador").fill(TOKEN);
  await page.getByRole("button", { name: "Carregar execuções" }).click();

  const row = page.getByRole("row", { name: /27\/11\/2026 14:05/ });
  await expect(row).toContainText("Pedida por alguém");
  await expect(row).toContainText("Limite de consultas ao ERP atingido");
  await expect(row).toContainText("120 lidos · 7 alterados");

  const withTable = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(withTable.violations).toEqual([]);

  const stored = await page.evaluate(
    () =>
      JSON.stringify({ ...localStorage }) +
      JSON.stringify({ ...sessionStorage }) +
      document.cookie +
      location.href,
  );
  expect(stored).not.toContain(TOKEN);

  await page.reload();

  await expect(page.getByLabel("Token de administrador")).toBeVisible();
  await expect(page.getByRole("table")).toHaveCount(0);
});

test("shows the rejection message for a wrong token", async ({ page }) => {
  await stubApi(page);
  await page.goto("/admin/erp-sync");

  await page.getByLabel("Token de administrador").fill("wrong");
  await page.getByRole("button", { name: "Carregar execuções" }).click();

  await expect(
    page.getByText(
      "Token recusado. Informe o token de administrador novamente.",
    ),
  ).toBeVisible();
});
