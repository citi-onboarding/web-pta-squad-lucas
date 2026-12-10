// Change s3-10-web-history-load-report, requirement "The report is accessible
// in both themes", and the no-access page of a manager on /carga.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

import {
  makeIssueDetail,
  makeReport,
} from "../src/features/historical-load/__tests__/fixtures";
import {
  appearances,
  chooseAppearance,
  expectAppearance,
} from "./support/appearance";
import { waitForSettledAnimations } from "./support/settled-animations";

test.describe.configure({ mode: "parallel" });

const loadPath = "/carga";
const groupLabel = "Título sem cliente";
const problemName = "Linha 415 · 894362";

// Simulated API: these tests prove nothing about cookies, CORS or the backend.
async function mockLoadApi(page: Page, role = "ADMIN") {
  const loadRequests: string[] = [];

  await page.route("**/api/v1/**", async (route) => {
    const { pathname } = new URL(route.request().url());
    const headers = {
      "access-control-allow-origin": new URL(page.url()).origin,
      "access-control-allow-credentials": "true",
      "access-control-allow-headers": "content-type",
    };

    if (pathname.endsWith("/auth/me")) {
      await route.fulfill({
        headers,
        json: {
          id: "3f0c8a52-6d1e-4b7a-9c43-2a5e8f1b7d90",
          name: "Test User",
          email: "user@example.com",
          role,
          erpSellerName: null,
        },
      });
    } else if (pathname.endsWith("/sync/status")) {
      await route.fulfill({
        headers,
        json: {
          lastSuccessfulSyncAt: "2026-11-27T17:05:00.000Z",
          running: false,
          erpAvailable: true,
        },
      });
    } else if (pathname.includes("/historical-load/")) {
      loadRequests.push(pathname);
      await route.fulfill({
        headers,
        json: pathname.endsWith("/report")
          ? makeReport()
          : makeIssueDetail({
              row: {
                id_titulo: "894362",
                id_cliente: null,
                num_pedido: "40718",
                parcela: "1",
                valor: "1250.00",
              },
            }),
      });
    } else {
      await route.fulfill({ status: 404, headers, json: { status: 404 } });
    }
  });

  return loadRequests;
}

async function expectNoAccessibilityViolations(page: Page) {
  await waitForSettledAnimations(page);
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();

  expect(violations).toEqual([]);
}

async function expectNoSidewaysScroll(page: Page) {
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    ),
  ).toBeLessThanOrEqual(0);
}

const titlesCard = (page: Page) =>
  page.getByRole("region", { name: "titulos.csv" });

const titlesGroup = (page: Page) =>
  titlesCard(page)
    .getByRole("group")
    .filter({ has: page.locator("summary", { hasText: groupLabel }) });

for (const appearance of appearances) {
  for (const width of [1280, 390]) {
    test(`No violations: report, open group and dialog, ${appearance}, ${width} px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 844 });
      await chooseAppearance(page, appearance);
      await mockLoadApi(page);
      await page.goto(loadPath);

      await expect(
        page.getByRole("heading", { level: 1, name: "Carga do histórico" }),
      ).toBeVisible();
      await expect(titlesCard(page)).toBeVisible();
      await expectAppearance(page, appearance);
      await expectNoSidewaysScroll(page);
      await expectNoAccessibilityViolations(page);

      await titlesGroup(page).locator("summary").click();
      await expect(
        titlesGroup(page).getByRole("button", { name: problemName }),
      ).toBeVisible();
      await expectNoSidewaysScroll(page);
      await expectNoAccessibilityViolations(page);

      await titlesGroup(page)
        .getByRole("button", { name: problemName })
        .click();
      const dialog = page.getByRole("dialog", { name: groupLabel });
      await expect(dialog.getByText("Linha original")).toBeVisible();
      await expect(dialog).toContainText("num_pedido");
      await expectNoSidewaysScroll(page);
      await expectNoAccessibilityViolations(page);
    });
  }
}

test("Keyboard: open a group, choose a problem and close the dialog with Escape", async ({
  page,
}) => {
  await mockLoadApi(page);
  await page.goto(loadPath);
  await expect(titlesCard(page)).toBeVisible();

  const summary = titlesGroup(page).locator("summary");
  for (let step = 0; step < 60; step++) {
    await page.keyboard.press("Tab");
    if (await summary.evaluate((element) => element === document.activeElement))
      break;
  }
  await expect(summary).toBeFocused();
  await page.keyboard.press("Enter");

  const problem = titlesGroup(page).getByRole("button", { name: problemName });
  await expect(problem).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(problem).toBeFocused();
  await page.keyboard.press("Enter");

  const dialog = page.getByRole("dialog", { name: groupLabel });
  await expect(dialog.getByText("Linha original")).toBeVisible();
  // The page behind the open dialog is inert: the focus never lands on it.
  // Past the last control a native modal dialog hands the focus to the
  // browser itself, which the page sees as the body.
  for (let step = 0; step < 4; step++) {
    await page.keyboard.press("Tab");
    expect(
      await dialog.evaluate(
        (element) =>
          document.activeElement === document.body ||
          element.contains(document.activeElement),
      ),
    ).toBe(true);
  }
  await expect(dialog).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(problem).toBeFocused();
});

test("Manager opens the address: no access and no request", async ({
  page,
}) => {
  const loadRequests = await mockLoadApi(page, "MANAGER");
  await page.goto(loadPath);

  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Você não tem acesso a esta página",
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Carga do histórico" }),
  ).toHaveCount(0);
  expect(loadRequests).toEqual([]);
});
