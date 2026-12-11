// Change s3-10-web-history-load-report, requirement "The report is accessible
// in both themes", and the no-access page of a manager on /carga.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

import {
  issueId,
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
const dialogTitle = "Detalhes da ocorrência";
const rowHeading = "Dados da linha original";

// A customer row with many columns, so that the dialog has to scroll on a
// short screen.
const customerRow = Object.fromEntries([
  ["Cód.", "C007"],
  ["Razão Social", "Construtora Floresta ME"],
  ...Array.from({ length: 40 }, (_, index) => [
    `Campo ${index + 1}`,
    `Valor ${index + 1}`,
  ]),
]);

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
          : pathname.endsWith(issueId(10_021))
            ? makeIssueDetail({
                id: issueId(10_021),
                sourceFile: "Clientes - Comercial.xlsx",
                rowNumber: 21,
                problemType: "erp_override_credit_limit",
                outcome: "ERP_PREVAILED",
                key: "C007",
                row: customerRow,
              })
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

const filesTable = (page: Page) =>
  page.getByRole("region", { name: "Arquivos de origem" });

const titlesFile = (page: Page) =>
  filesTable(page).getByRole("button", { name: /Títulos/ });

const titlesGroup = (page: Page) =>
  page.getByRole("button", { name: new RegExp(groupLabel) });

const problemButton = (page: Page) =>
  page.getByRole("button", { name: problemName });

// Tabs until the element has the focus, so the test does not depend on how
// many controls come before it.
async function tabTo(page: Page, target: Locator, key = "Tab") {
  for (let step = 0; step < 80; step++) {
    await page.keyboard.press(key);
    if (await target.evaluate((element) => element === document.activeElement))
      return;
  }
  await expect(target).toBeFocused();
}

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
      await expect(
        page.getByRole("region", { name: "Visão geral da carga" }),
      ).toBeVisible();
      await expectAppearance(page, appearance);
      await expectNoSidewaysScroll(page);
      await expectNoAccessibilityViolations(page);

      await titlesFile(page).click();
      await expect(
        filesTable(page).locator('[aria-current="true"]'),
      ).toHaveCount(1);
      await expect(titlesFile(page)).toHaveAttribute("aria-current", "true");

      await titlesGroup(page).click();
      await expect(titlesGroup(page)).toHaveAttribute("aria-expanded", "true");
      await expect(problemButton(page)).toBeVisible();
      await expectNoSidewaysScroll(page);
      await expectNoAccessibilityViolations(page);

      await page
        .getByRole("button", { name: "Ver todos os registros" })
        .click();
      await expect(page.getByText("36 de 36 registros")).toBeVisible();
      await expectNoSidewaysScroll(page);

      await problemButton(page).click();
      const dialog = page.getByRole("dialog", { name: dialogTitle });
      await expect(dialog.getByText(rowHeading)).toBeVisible();
      await expect(dialog).toContainText("num_pedido");
      await expectNoSidewaysScroll(page);
      await expectNoAccessibilityViolations(page);
    });
  }
}

test("Keyboard: choose a file, open a group, choose a record and close the dialog with Escape", async ({
  page,
}) => {
  await mockLoadApi(page);
  await page.goto(loadPath);
  await expect(titlesFile(page)).toBeVisible();

  await tabTo(page, titlesFile(page));
  await page.keyboard.press("Enter");
  await expect(titlesFile(page)).toHaveAttribute("aria-current", "true");

  await tabTo(page, titlesGroup(page));
  await page.keyboard.press("Enter");
  await expect(titlesGroup(page)).toHaveAttribute("aria-expanded", "true");

  const showAll = page.getByRole("button", { name: "Ver todos os registros" });
  await tabTo(page, showAll);
  await page.keyboard.press("Enter");
  await expect(page.getByText("36 de 36 registros")).toBeVisible();

  // The footer comes after the records: go back to the record by keyboard.
  await tabTo(page, problemButton(page), "Shift+Tab");
  await page.keyboard.press("Enter");

  const dialog = page.getByRole("dialog", { name: dialogTitle });
  await expect(dialog.getByText(rowHeading)).toBeVisible();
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
  await expect(problemButton(page)).toBeFocused();
});

test("Dialog shows the heading, line, summary and row, and Fechar detalhes returns the focus", async ({
  page,
}) => {
  await mockLoadApi(page);
  await page.goto(loadPath);
  await titlesFile(page).click();
  await titlesGroup(page).click();
  await problemButton(page).click();

  const dialog = page.getByRole("dialog", { name: dialogTitle });
  await expect(
    dialog.getByRole("heading", { level: 3, name: groupLabel }),
  ).toBeVisible();
  await expect(dialog).toContainText("titulos.csv · Linha 415 · Pendente");
  await expect(dialog.getByText("Valor original")).toBeVisible();
  await expect(dialog.getByText(rowHeading)).toBeVisible();

  await dialog.getByRole("button", { name: "Fechar detalhes" }).click();
  await expect(dialog).toBeHidden();
  await expect(problemButton(page)).toBeFocused();
});

test("Short screen: the dialog fits, the body scrolls and the title and Fechar stay visible", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 600 });
  await mockLoadApi(page);
  await page.goto(loadPath);
  await filesTable(page)
    .getByRole("button", { name: /Clientes/ })
    .click();
  await page
    .getByRole("button", { name: /Limite diferente do ERP/ })
    .first()
    .click();
  await page.getByRole("button", { name: "Linha 21 · C007" }).click();

  const dialog = page.getByRole("dialog", { name: dialogTitle });
  await expect(dialog.getByText(rowHeading)).toBeVisible();
  await waitForSettledAnimations(page);

  const box = await dialog.boundingBox();
  expect(box!.y).toBeGreaterThanOrEqual(0);
  expect(box!.y + box!.height).toBeLessThanOrEqual(600);
  const body = dialog
    .getByText(rowHeading)
    .locator("xpath=ancestor::div[contains(@class,'overflow-y-auto')][1]");
  expect(
    await body.evaluate(
      (element) => element.scrollHeight > element.clientHeight,
    ),
  ).toBe(true);
  await expect(
    dialog.getByRole("heading", { level: 2, name: dialogTitle }),
  ).toBeInViewport();
  await expect(
    dialog.getByRole("button", { name: "Fechar", exact: true }),
  ).toBeInViewport();
});

test("Reduced motion: an opened group shows its records at once", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await mockLoadApi(page);
  await page.goto(loadPath);
  await titlesFile(page).click();
  await expect(titlesGroup(page)).toBeVisible();

  const body = page.locator(
    `[id="${await titlesGroup(page).getAttribute("aria-controls")}"]`,
  );
  await titlesGroup(page).click();

  await expect(problemButton(page)).toBeVisible();
  expect(
    await body.evaluate(
      (element) => getComputedStyle(element).transitionDuration,
    ),
  ).toBe("0s");
  expect(
    await body.evaluate((element) => element.getBoundingClientRect().height),
  ).toBeGreaterThan(0);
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
