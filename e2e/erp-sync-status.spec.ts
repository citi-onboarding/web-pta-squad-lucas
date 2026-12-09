import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

test.describe.configure({ mode: "parallel" });

const syncedMessage = "ERP sincronizado em 27/11/2026 14:05";
const failureNote =
  "O estado vem do resultado da última execução, não de uma verificação do ERP neste momento.";

const SYNCED = {
  lastSuccessfulSyncAt: "2026-11-27T17:05:00.000Z",
  running: false,
  erpAvailable: true,
};

// Simulated API: these tests prove nothing about cookies, CORS or the backend.
async function mockApi(
  page: Page,
  { role, status }: { role: string | null; status: unknown },
) {
  await page.route("**/api/v1/**", async (route) => {
    const url = route.request().url();
    const headers = {
      "access-control-allow-origin": new URL(page.url()).origin,
      "access-control-allow-credentials": "true",
      "access-control-allow-headers": "content-type",
    };

    if (url.endsWith("/auth/me")) {
      await route.fulfill(
        role
          ? {
              status: 200,
              headers,
              json: {
                id: "3f0c8a52-6d1e-4b7a-9c43-2a5e8f1b7d90",
                name: "Test User",
                email: "user@example.com",
                role,
                erpSellerName: role === "SELLER" ? "TEST SELLER" : null,
              },
            }
          : { status: 401, headers, json: { status: 401 } },
      );

      return;
    }

    if (url.endsWith("/sync/status")) {
      await route.fulfill({ status: 200, headers, json: status });

      return;
    }

    if (url.endsWith("/users") || url.endsWith("/sync/runs")) {
      await route.fulfill({ headers, json: [] });
      return;
    }

    await route.fulfill({ status: 404, headers, json: { status: 404 } });
  });
}

test("shows the sync status above a signed-in page without accessibility violations", async ({
  page,
}) => {
  await mockApi(page, { role: "SELLER", status: SYNCED });
  await page.goto("/clientes");

  const header = page.locator(".shell-header");
  await expect(header.getByRole("status")).toHaveText(syncedMessage);
  await expect(
    header.getByRole("button", { name: syncedMessage }),
  ).toBeVisible();

  const accessibility = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();

  expect(accessibility.violations).toEqual([]);
});

test("shows the outage message when the ERP is down", async ({ page }) => {
  await mockApi(page, {
    role: "SELLER",
    status: { ...SYNCED, erpAvailable: false },
  });
  await page.goto("/clientes");

  // The page announces its own states too, so only the header is read.
  await expect(page.locator(".shell-header").getByRole("status")).toContainText(
    /ERP fora do ar · dados de (\d{2}:\d{2}|\d{2}\/\d{2}\/\d{4} \d{2}:\d{2})/,
  );
});

test("does not show the sync status on the sign-in screen", async ({
  page,
}) => {
  await mockApi(page, { role: null, status: SYNCED });
  await page.goto("/entrar");

  await expect(
    page.getByRole("heading", { name: "Bem-vindo(a) de volta" }),
  ).toBeVisible();
  await expect(
    page.getByText(/ERP sincronizado em|Sincronizado com o ERP em/),
  ).toHaveCount(0);
});

for (const dark of [false, true]) {
  test(`opens and fits the ERP panel at 390 px in ${dark ? "dark" : "light"} mode`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await mockApi(page, { role: "ADMIN", status: SYNCED });
    await page.goto("/usuarios");
    if (dark) await page.getByRole("switch", { name: "Modo escuro" }).click();

    const trigger = page.getByRole("button", { name: syncedMessage });
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await trigger.focus();
    await page.keyboard.press("Enter");

    const panel = page.getByRole("dialog", { name: "Conexão com o ERP" });
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await expect(
      panel.getByRole("img", { name: "Sincronizado" }),
    ).toBeVisible();
    await expect(panel.getByText("27/11/2026 14:05")).toBeVisible();
    await expect(panel).toBeInViewport({ ratio: 1 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(390);
    const accessibility = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(accessibility.violations).toEqual([]);

    const link = panel.getByRole("link", { name: /Ver execuções/ });
    await page.keyboard.press("Tab");
    await expect(link).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
    await expect(trigger).toBeFocused();

    await page.keyboard.press("Enter");
    await link.click();
    await expect(page).toHaveURL(/\/sincronizacao$/);
    await expect(panel).toBeHidden();
  });
}

test("shows a failed status as the result of the last run", async ({
  page,
}, testInfo) => {
  await mockApi(page, {
    role: "SELLER",
    status: { ...SYNCED, erpAvailable: false },
  });
  await page.goto("/clientes");

  await page.getByRole("button", { name: /ERP fora do ar/ }).click();
  const panel = page.getByRole("dialog", { name: "Conexão com o ERP" });
  await expect(
    panel.getByRole("img", { name: "Última sincronização falhou" }),
  ).toBeVisible();
  await expect(
    panel.getByText(
      "A última tentativa de sincronizar com o ERP falhou. O portal continua com os dados já sincronizados.",
    ),
  ).toBeVisible();
  await expect(panel.getByText(failureNote)).toBeVisible();
  await expect(panel.getByRole("link", { name: /Ver execuções/ })).toHaveCount(
    0,
  );
  await page.screenshot({
    animations: "disabled",
    path: testInfo.outputPath("failed-sync.png"),
  });
});

test("shows progress before the first successful sync and respects reduced motion", async ({
  page,
}, testInfo) => {
  await mockApi(page, {
    role: "SELLER",
    status: { lastSuccessfulSyncAt: null, erpAvailable: null, running: true },
  });
  await page.goto("/clientes");

  await page.getByRole("button", { name: "Sincronizando com o ERP…" }).click();
  const panel = page.getByRole("dialog", { name: "Conexão com o ERP" });
  const picture = panel.getByRole("img", {
    name: "Sincronização em andamento",
  });
  await expect(picture).toBeVisible();
  await expect(panel.getByText("Nenhuma ainda")).toBeVisible();
  await expect(
    panel.getByText(
      "Uma sincronização está em andamento. Os dados do portal vêm do ERP.",
    ),
  ).toBeVisible();
  await expect(picture.locator(".sc-pulse")).toHaveCSS(
    "animation-name",
    "sc-flow",
  );
  await expect(panel).toHaveCSS("opacity", "1");
  await page.screenshot({
    path: testInfo.outputPath("first-sync-running.png"),
  });

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(picture.locator(".sc-pulse")).toHaveCSS(
    "animation-name",
    "none",
  );
});
