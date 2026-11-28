import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

import { contracts } from "../src/features/contracts/__tests__/fixtures";

const api = "http://localhost:3001/api/v1/contracts";
const viewports = [
  { name: "desktop", width: 1280, height: 800 },
  { name: "390 px", width: 390, height: 800 },
];

async function expectAccessible(page: Page) {
  const accessibility = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();

  expect(accessibility.violations).toEqual([]);
}

for (const viewport of viewports) {
  test.describe(`contracts page at ${viewport.name}`, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } });

    test("lists the six seeded contracts without accessibility violations or page scroll", async ({
      page,
    }) => {
      await page.route(api, (route) => route.fulfill({ json: contracts }));
      await page.goto("/contratos");

      await expect(
        page.getByRole("heading", { name: "Contratos de fornecimento" }),
      ).toBeVisible();
      await expect(page.getByRole("row")).toHaveCount(7);
      await expect(page.getByText("Avisar até 24/11/2026")).toBeVisible();
      await expectAccessible(page);

      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      );
      expect(overflow).toBe(false);
    });

    test("shows the error state and recovers on retry", async ({ page }) => {
      let fail = true;
      await page.route(api, (route) =>
        fail
          ? route.fulfill({ status: 500, json: {} })
          : route.fulfill({ json: contracts }),
      );
      await page.goto("/contratos");

      await expect(page.getByRole("alert")).toContainText(
        "Não foi possível carregar os contratos.",
      );
      await expectAccessible(page);

      fail = false;
      await page.getByRole("button", { name: "Tentar novamente" }).click();
      await expect(page.getByRole("table")).toBeVisible();
    });

    test("shows the empty state", async ({ page }) => {
      await page.route(api, (route) => route.fulfill({ json: [] }));
      await page.goto("/contratos");

      await expect(page.getByText("Nenhum contrato cadastrado.")).toBeVisible();
      await expectAccessible(page);
    });
  });
}
