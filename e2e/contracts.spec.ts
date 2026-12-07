import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

import { contracts } from "../src/features/contracts/__tests__/fixtures";
import { waitForSettledAnimations } from "./support/settled-animations";
import {
  appearances,
  chooseAppearance,
  expectAppearance,
} from "./support/appearance";

type Response = { status?: number; json: unknown };

const user = {
  id: "3f0c8a52-6d1e-4b7a-9c43-2a5e8f1b7d90",
  name: "Test User",
  email: "user@example.com",
  role: "MANAGER",
  erpSellerName: null,
};
const viewports = [
  { name: "desktop", width: 1280, height: 800 },
  { name: "390 px", width: 390, height: 800 },
];

// Simulated API: signed in as a manager, so the contracts route is reachable.
async function mockApi(page: Page, contractsResponse: () => Response) {
  await page.route("**/api/v1/**", async (route) => {
    const url = route.request().url();
    const headers = {
      "access-control-allow-origin": new URL(page.url()).origin,
      "access-control-allow-credentials": "true",
      "access-control-allow-headers": "content-type",
    };
    const answer = (response: Response) =>
      route.fulfill({ ...response, headers });

    if (url.endsWith("/auth/me")) {
      return answer({ json: user });
    }

    if (url.endsWith("/sync/status")) {
      return answer({
        json: {
          lastSuccessfulSyncAt: "2026-11-27T17:05:00.000Z",
          running: false,
          erpAvailable: true,
        },
      });
    }

    if (url.endsWith("/contracts")) {
      return answer(contractsResponse());
    }

    return answer({ status: 404, json: { status: 404 } });
  });
}

async function expectAccessible(page: Page) {
  await waitForSettledAnimations(page);
  const accessibility = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();

  expect(accessibility.violations).toEqual([]);
}

for (const appearance of appearances)
  for (const viewport of viewports) {
    test.describe(`contracts page at ${viewport.name}, ${appearance}`, () => {
      test.use({
        viewport: { width: viewport.width, height: viewport.height },
      });
      test.beforeEach(async ({ page }) => {
        await chooseAppearance(page, appearance);
      });

      test("lists the six seeded contracts without accessibility violations or page scroll", async ({
        page,
      }) => {
        await mockApi(page, () => ({ json: contracts }));
        await page.goto("/contratos");

        await expect(
          page.getByRole("heading", { name: "Contratos de fornecimento" }),
        ).toBeVisible();
        await expectAppearance(page, appearance);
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
        await mockApi(page, () =>
          fail ? { status: 500, json: {} } : { json: contracts },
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
        await mockApi(page, () => ({ json: [] }));
        await page.goto("/contratos");

        await expect(
          page.getByText("Nenhum contrato cadastrado."),
        ).toBeVisible();
        await expectAccessible(page);
      });
    });
  }

test("sends a signed-in seller away from the contracts page", async ({
  page,
}) => {
  let contractsRequested = false;
  await mockApi(page, () => {
    contractsRequested = true;

    return { json: contracts };
  });
  await page.route("**/api/v1/auth/me", (route) =>
    route.fulfill({
      json: { ...user, role: "SELLER", erpSellerName: "TEST SELLER" },
      headers: {
        "access-control-allow-origin": new URL(page.url()).origin,
        "access-control-allow-credentials": "true",
      },
    }),
  );
  await page.goto("/contratos");

  await expect(
    page.getByText("Você não tem acesso a esta página"),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Contratos de fornecimento" }),
  ).toHaveCount(0);
  expect(contractsRequested).toBe(false);
});
