import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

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

    await route.fulfill({ status: 404, headers, json: { status: 404 } });
  });
}

test("shows the sync status above a signed-in page without accessibility violations", async ({
  page,
}) => {
  await mockApi(page, { role: "SELLER", status: SYNCED });
  await page.goto("/clientes");

  await expect(page.getByRole("status")).toHaveText(
    "Sincronizado com o ERP em 27/11/2026 14:05",
  );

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

  await expect(page.getByRole("status")).toContainText(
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
  await expect(page.getByText(/Sincronizado com o ERP/)).toHaveCount(0);
});
