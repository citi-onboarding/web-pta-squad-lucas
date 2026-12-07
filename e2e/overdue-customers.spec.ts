import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

import { weeklyRevenue } from "../src/features/dashboard/__tests__/fixtures";
import { overdueCustomersFixture } from "../src/features/overdue-customers/__tests__/fixtures";
import { waitForSettledAnimations } from "./support/settled-animations";

test.describe.configure({ mode: "parallel" });

type MockResponse = { status?: number; json: unknown };

const managerUser = {
  id: "3f0c8a52-6d1e-4b7a-9c43-2a5e8f1b7d90",
  name: "Fernanda Cavalcanti",
  email: "fernanda@distrilux.com.br",
  role: "MANAGER",
  erpSellerName: null,
};

const viewports = [
  { name: "desktop", width: 1280, height: 800 },
  { name: "390 px", width: 390, height: 800 },
];

async function mockApi(
  page: Page,
  options: {
    role?: string;
    overdueResponse?: (sellerId: string | null) => MockResponse;
  } = {},
) {
  const role = options.role ?? "MANAGER";
  await page.route("**/api/v1/**", async (route) => {
    const parsedUrl = new URL(route.request().url());
    const headers = {
      "access-control-allow-origin": new URL(page.url()).origin,
      "access-control-allow-credentials": "true",
      "access-control-allow-headers": "content-type",
    };
    const answer = (response: MockResponse) =>
      route.fulfill({ ...response, headers });

    if (parsedUrl.pathname.endsWith("/auth/me")) {
      return answer({ json: { ...managerUser, role } });
    }

    if (parsedUrl.pathname.endsWith("/sync/status")) {
      return answer({
        json: {
          lastSuccessfulSyncAt: "2026-11-27T17:05:00.000Z",
          running: false,
          erpAvailable: true,
        },
      });
    }

    if (parsedUrl.pathname.endsWith("/dashboard/weekly-revenue")) {
      return answer({ json: weeklyRevenue });
    }

    if (parsedUrl.pathname.endsWith("/contracts")) {
      return answer({ json: [] });
    }

    if (parsedUrl.pathname.endsWith("/overdue-customers")) {
      const sellerId = parsedUrl.searchParams.get("sellerId");
      if (options.overdueResponse) {
        return answer(options.overdueResponse(sellerId));
      }
      const items = sellerId
        ? overdueCustomersFixture.items.filter(
            (entry) => entry.seller?.id === sellerId,
          )
        : overdueCustomersFixture.items;
      return answer({
        json: { sellers: overdueCustomersFixture.sellers, items },
      });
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

for (const viewport of viewports) {
  test.describe(`overdue customers page at ${viewport.name}`, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } });

    test("lists overdue customers, filters by seller, expands receivables, and has zero axe violations", async ({
      page,
    }) => {
      await mockApi(page);
      await page.goto("/painel");

      await expect(
        page.getByRole("heading", { name: "Painel do comercial" }),
      ).toBeVisible();
      await page.getByRole("tab", { name: "Clientes em atraso" }).click();
      const table = page.getByRole("table", { name: "Clientes em atraso" });
      await expect(table).toBeVisible();
      await expectAccessible(page);

      await expect
        .poll(() =>
          page.evaluate(
            () =>
              document.documentElement.scrollWidth -
              document.documentElement.clientWidth,
          ),
        )
        .toBeLessThanOrEqual(0);

      await page
        .getByRole("button", { name: /Comercial Sobral S\.A\./i })
        .click();
      await expect(
        page.getByRole("table", {
          name: /Títulos vencidos de Comercial Sobral S\.A\./i,
        }),
      ).toBeVisible();
      await expect(page.getByText("20/10/2026")).toBeVisible();
      await expectAccessible(page);

      await page
        .getByRole("combobox", { name: "Carteira" })
        .selectOption("seller-patricia");
      await expect(table.getByText("Elétrica Arcoverde ME")).toBeVisible();
      await expect(table.getByText("Comercial Sobral S.A.")).toHaveCount(0);
    });
  });
}

test("denies access to SELLER role on /painel", async ({ page }) => {
  await mockApi(page, { role: "SELLER" });
  await page.goto("/painel");

  await expect(
    page.getByText("Você não tem acesso a esta página"),
  ).toBeVisible();
});

test("sorts overdue amounts without refetching and passes dark axe checks at 390 px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  let overdueRequests = 0;
  await mockApi(page, {
    overdueResponse: () => {
      overdueRequests += 1;
      return { json: overdueCustomersFixture };
    },
  });
  await page.goto("/painel");
  await page.getByRole("switch", { name: "Modo escuro" }).click();
  await page.getByRole("tab", { name: "Clientes em atraso" }).click();
  const table = page.getByRole("table", { name: "Clientes em atraso" });
  await expect(table.getByRole("row").nth(1)).toContainText(
    "Comercial Sobral S.A.",
  );
  const order = page.getByRole("combobox", { name: "Ordenar por" });
  const before = overdueRequests;
  await order.selectOption({ label: "Maior valor" });
  await expect(table.getByRole("row").nth(1)).toContainText(
    "Instaladora Surubim S.A.",
  );
  expect(overdueRequests).toBe(before);
  await expect(page.getByText("em 3 carteiras")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  );
  await expectAccessible(page);
});
