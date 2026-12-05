import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

import {
  cutoffRevenue,
  weeklyRevenue,
} from "../src/features/dashboard/__tests__/fixtures";
import { overdueCustomersFixture } from "../src/features/overdue-customers/__tests__/fixtures";

async function mockDashboard(page: Page, role = "MANAGER") {
  const weeks: (string | null)[] = [];
  await page.route("**/api/v1/**", async (route) => {
    const url = new URL(route.request().url());
    const headers = {
      "access-control-allow-origin": new URL(page.url()).origin,
      "access-control-allow-credentials": "true",
    };
    if (url.pathname.endsWith("/auth/me")) {
      return route.fulfill({
        headers,
        json: {
          id: "3f0c8a52-6d1e-4b7a-9c43-2a5e8f1b7d90",
          name: "Fernanda Cavalcanti",
          email: "user@example.com",
          role,
          erpSellerName: role === "SELLER" ? "TEST SELLER" : null,
        },
      });
    }
    if (url.pathname.endsWith("/sync/status")) {
      return route.fulfill({
        headers,
        json: {
          lastSuccessfulSyncAt: "2026-10-09T17:05:00.000Z",
          running: false,
          erpAvailable: true,
        },
      });
    }
    if (url.pathname.endsWith("/dashboard/weekly-revenue")) {
      const week = url.searchParams.get("weekStart");
      weeks.push(week);
      return route.fulfill({
        headers,
        json: week === "2026-09-28" ? cutoffRevenue : weeklyRevenue,
      });
    }
    if (url.pathname.endsWith("/overdue-customers")) {
      return route.fulfill({ headers, json: overdueCustomersFixture });
    }
    return route.fulfill({ headers, status: 404, json: { status: 404 } });
  });
  return weeks;
}

for (const width of [1280, 390]) {
  test.describe(`weekly dashboard at ${width}px`, () => {
    test.use({ viewport: { width, height: 800 } });

    test("compares both weeks, switches sections, and passes the axe checks", async ({
      page,
    }) => {
      const weeks = await mockDashboard(page);
      await page.goto("/painel");

      await expect(page.getByText(/R\$\s*1\.250,50/)).toBeVisible();
      await expect(page.getByText(/R\$\s*1\.000,40/)).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Próxima semana" }),
      ).toBeDisabled();
      const a11y = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      expect(a11y.violations).toEqual([]);
      expect(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth <=
            document.documentElement.clientWidth,
        ),
      ).toBe(true);

      await page.getByLabel("Semana de referência").fill("2026-09-28");
      await expect(page.getByText("Bia Dias")).toBeVisible();
      await expect(page.getByText(/R\$\s*2\.500,00/)).toBeVisible();
      expect(weeks).toEqual([null, "2026-09-28"]);

      await page.getByRole("tab", { name: "Clientes em atraso" }).click();
      await expect(
        page.getByRole("table", { name: "Clientes em atraso" }),
      ).toBeVisible();
      await page.getByRole("tab", { name: "Semana" }).click();
      await expect(page.getByRole("tab", { name: "Semana" })).toHaveAttribute(
        "aria-selected",
        "true",
      );
    });
  });
}

for (const role of ["SELLER", "ADMIN"]) {
  test(`denies ${role} without requesting weekly revenue`, async ({ page }) => {
    const weeks = await mockDashboard(page, role);
    await page.goto("/painel");
    await expect(
      page.getByText("Você não tem acesso a esta página"),
    ).toBeVisible();
    expect(weeks).toEqual([]);
  });
}

for (const width of [1280, 390]) {
  test(`reserves future card positions at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await mockDashboard(page);
    await page.goto("/painel");
    const revenue = page.getByRole("region", { name: "Faturamento da semana" });
    const overdue = page.getByRole("region", { name: "Clientes em atraso" });
    await expect(overdue.getByText("3", { exact: true })).toBeVisible();
    await expect(
      overdue.getByText(/33\.751,30 em títulos vencidos/),
    ).toBeVisible();
    const revenueBox = (await revenue.boundingBox())!;
    const overdueBox = (await overdue.boundingBox())!;
    const sellerBox = (await page
      .getByRole("region", { name: "Faturamento por vendedor" })
      .boundingBox())!;
    const stateBox = (await page
      .getByRole("table", { name: "Faturamento por estado" })
      .boundingBox())!;
    expect(overdueBox.y).toBeGreaterThanOrEqual(sellerBox.y + sellerBox.height);
    expect(stateBox.y).toBeGreaterThanOrEqual(overdueBox.y + overdueBox.height);
    if (width === 1280) {
      expect(revenueBox.width / sellerBox.width).toBeGreaterThan(0.45);
      expect(revenueBox.width / sellerBox.width).toBeLessThan(0.51);
      expect(overdueBox.width / sellerBox.width).toBeGreaterThan(0.28);
      expect(overdueBox.width / sellerBox.width).toBeLessThan(0.34);
    } else {
      expect(Math.abs(revenueBox.width - sellerBox.width)).toBeLessThan(2);
      expect(Math.abs(overdueBox.width - sellerBox.width)).toBeLessThan(2);
    }
    const a11y = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(a11y.violations).toEqual([]);
  });
}
