import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

test.describe.configure({ mode: "parallel" });

const successfulRun = {
  id: "run-1",
  kind: "AUTOMATIC",
  startedAt: "2026-11-27T17:05:00.000Z",
  finishedAt: "2026-11-27T17:06:15.000Z",
  result: "SUCCESS",
  recordsRead: 120,
  recordsChanged: 7,
  errorDetail: null,
};

const rateLimitedRun = {
  ...successfulRun,
  kind: "MANUAL",
  result: "RATE_LIMITED",
};

// Simulated API: these tests prove nothing about cookies, CORS or the backend.
async function mockApi(
  page: Page,
  role: string,
  runs = [rateLimitedRun],
  status = 200,
) {
  const runsRequests: Record<string, string>[] = [];

  await page.route("**/api/v1/**", async (route) => {
    const url = route.request().url();
    const headers = {
      "access-control-allow-origin": new URL(page.url()).origin,
      "access-control-allow-credentials": "true",
      "access-control-allow-headers": "content-type",
    };

    if (url.endsWith("/auth/me")) {
      await route.fulfill({
        status: 200,
        headers,
        json: {
          id: "3f0c8a52-6d1e-4b7a-9c43-2a5e8f1b7d90",
          name: "Test User",
          email: "user@example.com",
          role,
          erpSellerName: role === "SELLER" ? "TEST SELLER" : null,
        },
      });

      return;
    }

    if (url.endsWith("/sync/status")) {
      const json =
        status === 200
          ? {
              lastSuccessfulSyncAt: "2026-11-27T17:05:00.000Z",
              running: false,
              erpAvailable: null,
            }
          : { status };
      await route.fulfill({ status, headers, json });

      return;
    }

    if (url.endsWith("/sync/runs")) {
      runsRequests.push(route.request().headers());
      await route.fulfill({
        status: 200,
        headers,
        json: runs,
      });

      return;
    }

    await route.fulfill({ status: 404, headers, json: { status: 404 } });
  });

  return runsRequests;
}

test("lists the runs for an administrator without asking for a token", async ({
  page,
}) => {
  const runsRequests = await mockApi(page, "ADMIN");
  await page.goto("/sincronizacao");

  await expect(
    page.getByRole("heading", { level: 1, name: "Sincronização com o ERP" }),
  ).toBeVisible();
  await expect(
    page.getByRole("table").getByText("Limite de consultas ao ERP atingido"),
  ).toBeVisible();
  await expect(page.getByLabel("Token de administrador")).toHaveCount(0);
  expect(runsRequests[0]?.["authorization"]).toBeUndefined();

  const accessibility = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();

  expect(accessibility.violations).toEqual([]);
});

test("stacks each run at 390 px without horizontal scroll", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockApi(page, "ADMIN");
  await page.goto("/sincronizacao");
  await expect(page.getByText("120 lidos · 7 alterados")).toBeVisible();

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );

  expect(overflow).toBeLessThanOrEqual(0);
});

test("refuses another role", async ({ page }) => {
  const runsRequests = await mockApi(page, "SELLER");
  await page.goto("/sincronizacao");

  await expect(
    page.getByText("Você não tem acesso a esta página"),
  ).toBeVisible();
  expect(runsRequests).toHaveLength(0);
});

test("uses the newest execution for the summary and one request for the whole screen", async ({
  page,
}) => {
  const runsRequests = await mockApi(page, "ADMIN", [
    {
      ...successfulRun,
      id: "partial",
      result: "PARTIAL",
      startedAt: "2026-11-27T16:00:00Z",
    },
    successfulRun,
    {
      ...successfulRun,
      id: "failed",
      result: "FAILED",
      startedAt: "2026-11-27T15:00:00Z",
    },
  ]);
  await page.goto("/sincronizacao");

  await expect(
    page.getByText("Acompanhe a cópia dos dados do ERP para o portal."),
  ).toBeVisible();
  const integration = page.getByRole("region", {
    name: "Integração com o ERP",
  });
  await expect(integration.getByRole("status")).toHaveText(
    "Sincronizado com o ERP em 27/11/2026 14:05",
  );
  const metric = page
    .getByText("Estado da execução", { exact: true })
    .locator("..");
  await expect(metric).toContainText("Concluída");
  await expect(metric).toContainText("Automática · 27/11/2026 14:05");
  await expect(page.getByText("1 min 15 s", { exact: true })).toBeVisible();
  await expect(
    page.getByText(
      "7 alterados · 2 execuções com falha ou parciais no histórico",
    ),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Histórico de execuções" }),
  ).toBeVisible();
  expect(runsRequests).toHaveLength(1);

  const background = await metric.evaluate(
    (element) => getComputedStyle(element).backgroundColor,
  );
  const color = await metric.evaluate(
    (element) => getComputedStyle(element).color,
  );
  await metric.hover();
  await expect(metric).toHaveCSS("background-color", background);
  await expect(metric).toHaveCSS("color", color);
});

test("reports the newest rate-limited run in the panel while the header keeps the previous sync", async ({
  page,
}, testInfo) => {
  await mockApi(page, "ADMIN");
  await page.goto("/sincronizacao");

  const integration = page.getByRole("region", {
    name: "Integração com o ERP",
  });
  await expect(
    integration.getByRole("img", { name: "Última sincronização falhou" }),
  ).toBeVisible();
  await expect(
    integration.getByText(
      "O estado vem do resultado da última execução, não de uma verificação do ERP neste momento.",
    ),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "ERP sincronizado em 27/11/2026 14:05" }),
  ).toBeVisible();
  await expect(
    page.getByText("Limite atingido", { exact: true }),
  ).toBeVisible();
  await page.screenshot({
    animations: "disabled",
    path: testInfo.outputPath("rate-limited-run.png"),
  });
});

test("scans the administration screen with axe in dark mode at 390 px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockApi(page, "ADMIN", [successfulRun]);
  await page.goto("/sincronizacao");
  await page.getByRole("switch", { name: "Modo escuro" }).click();

  await expect(page.getByText("1 min 15 s", { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  );
  const accessibility = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(accessibility.violations).toEqual([]);
});

test("keeps the recorded failure separate from an unavailable sync status", async ({
  page,
}) => {
  await mockApi(page, "ADMIN", [rateLimitedRun], 503);
  await page.goto("/sincronizacao");

  await expect(
    page.getByRole("button", { name: "Status da sincronização indisponível" }),
  ).toBeVisible();
  await expect(
    page.getByText("Limite atingido", { exact: true }),
  ).toBeVisible();

  const integration = page.getByRole("region", {
    name: "Integração com o ERP",
  });
  await expect(
    integration.getByRole("img", { name: "Última sincronização falhou" }),
  ).toBeVisible();
  await expect(
    integration.getByText(
      "O estado vem do resultado da última execução, não de uma verificação do ERP neste momento.",
    ),
  ).toBeVisible();
  const accessibility = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(accessibility.violations).toEqual([]);
});
