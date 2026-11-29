import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

// Simulated API: these tests prove nothing about cookies, CORS or the backend.
async function mockApi(page: Page, role: string) {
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
      await route.fulfill({
        status: 200,
        headers,
        json: {
          lastSuccessfulSyncAt: "2026-11-27T17:05:00.000Z",
          running: false,
          erpAvailable: true,
        },
      });

      return;
    }

    if (url.endsWith("/sync/runs")) {
      runsRequests.push(route.request().headers());
      await route.fulfill({
        status: 200,
        headers,
        json: [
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
        ],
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
    page.getByText("Limite de consultas ao ERP atingido"),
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
