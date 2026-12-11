import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

import { riskList } from "../src/features/churn-risk/__tests__/fixtures";
import { contracts } from "../src/features/contracts/__tests__/fixtures";
import {
  cutoffRevenue,
  weeklyRevenue,
} from "../src/features/dashboard/__tests__/fixtures";
import { overdueCustomersFixture } from "../src/features/overdue-customers/__tests__/fixtures";

test.describe.configure({ mode: "parallel" });

async function mockDashboard(
  page: Page,
  role = "MANAGER",
  notices = contracts,
) {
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
    if (url.pathname.endsWith("/dashboard/monthly-revenue")) {
      const months = [2025, 2026].flatMap((year) =>
        Array.from({ length: 12 }, (_, index) => ({
          month: `${year}-${String(index + 1).padStart(2, "0")}`,
          totalCents: year === 2026 && index === 11 ? 425_500 : 10_000,
        })),
      );
      return route.fulfill({ headers, json: { months } });
    }
    if (url.pathname.endsWith("/dashboard/monthly-revenue/2026-12")) {
      return route.fulfill({
        headers,
        json: {
          month: "2026-12",
          totalCents: 425_500,
          previousYearTotalCents: 10_000,
          changePct: 4155,
          bySeller: [
            {
              sellerId: null,
              sellerName: "Sem carteira",
              revenueCents: 425_500,
              sharePct: 100,
            },
          ],
          categoryBreakdown: {
            source: "PORTAL_ORDER_ITEMS",
            coverage: "UNAVAILABLE",
            items: [],
          },
        },
      });
    }
    if (url.pathname.endsWith("/churn-risk")) {
      return route.fulfill({ headers, json: riskList });
    }
    if (url.pathname.endsWith("/contracts")) {
      return role === "MANAGER"
        ? route.fulfill({ headers, json: notices })
        : route.fulfill({ headers, status: 403, json: { status: 403 } });
    }
    if (url.pathname.endsWith("/overdue-customers")) {
      return route.fulfill({ headers, json: overdueCustomersFixture });
    }
    return route.fulfill({ headers, status: 404, json: { status: 404 } });
  });
  return weeks;
}

test("opens monthly evolution by keyboard at 390px without page overflow", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await mockDashboard(page);
  await page.goto("/painel");

  const tab = page.getByRole("tab", { name: /Evolução mensal/ });
  await expect(tab).toBeEnabled();
  await tab.focus();
  await page.keyboard.press("Enter");

  const panel = page.getByRole("tabpanel", { name: /Evolução mensal/ });
  const bar = panel.getByRole("button", {
    name: /dez.*2026.*R\$\s*4\.255,00/i,
  });
  await bar.focus();
  await expect(bar).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Sem carteira")).toBeVisible();
  const backLink = page.getByRole("link", {
    name: /Voltar para evolução mensal/i,
  });
  await expect(backLink).toBeVisible();
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth <=
        document.documentElement.clientWidth,
    ),
  ).toBe(true);
  await backLink.click();
  await expect(
    page.getByRole("tabpanel", { name: /Evolução mensal/ }),
  ).toBeVisible();
});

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

      await page.getByLabel("Semana de referência").fill("2026-09-30");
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
  test(`arranges the dashboard blocks and passes axe at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await mockDashboard(page);
    await page.goto("/painel");
    if (width === 390)
      await page.getByRole("switch", { name: "Modo escuro" }).click();

    const alert = page.getByRole("region", { name: "Avisos que pedem ação" });
    const tabs = page.getByRole("tablist");
    const revenue = page.getByRole("region", { name: "Faturamento semanal" });
    const risk = page.getByRole("region", { name: "Clientes em risco" });
    const pending = page.getByRole("region", {
      name: "Pendências operacionais",
    });
    const sellers = page.getByRole("region", {
      name: "Faturamento por vendedor",
    });
    const states = page.getByRole("region", { name: "Faturamento por estado" });

    await expect(alert).toContainText("3 avisos pedem ação");
    await expect(risk.getByText("2", { exact: true })).toBeVisible();
    await expect(risk.getByText("1 risco alto")).toBeVisible();
    await expect(risk.getByText("1 risco médio")).toBeVisible();
    await expect(
      risk.getByRole("link", { name: "Ver clientes" }),
    ).toHaveAttribute("href", "/clientes-em-risco");
    if (width === 1280) {
      for (const row of [
        sellers.getByRole("listitem").first(),
        states.getByRole("row").nth(1),
      ]) {
        const initial = await row.evaluate(
          (element) => getComputedStyle(element).backgroundColor,
        );
        await row.hover();
        await expect(row).toHaveCSS("background-color", initial);
      }
    }
    await expect(pending.getByText("Pedidos no financeiro")).toBeVisible();
    const [
      bannerBox,
      tabsBox,
      revenueBox,
      riskBox,
      pendingBox,
      sellerBox,
      stateBox,
    ] = await Promise.all(
      [alert, tabs, revenue, risk, pending, sellers, states].map((block) =>
        block.boundingBox(),
      ),
    );
    expect(bannerBox!.y + bannerBox!.height).toBeLessThanOrEqual(tabsBox!.y);
    expect(pendingBox!.y).toBeGreaterThan(riskBox!.y + riskBox!.height);
    expect(sellerBox!.y).toBeGreaterThan(pendingBox!.y + pendingBox!.height);
    if (width === 1280) {
      expect(riskBox!.x).toBeGreaterThan(revenueBox!.x + revenueBox!.width);
      expect(stateBox!.x).toBeGreaterThan(sellerBox!.x + sellerBox!.width);
    } else {
      expect(riskBox!.y).toBeGreaterThan(revenueBox!.y + revenueBox!.height);
      expect(stateBox!.y).toBeGreaterThan(sellerBox!.y + sellerBox!.height);
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    const a11y = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(a11y.violations).toEqual([]);
  });
}

for (const section of ["Avisos que pedem ação", "Pendências operacionais"]) {
  test(`opens the unfiltered contracts page from ${section}`, async ({
    page,
  }) => {
    await mockDashboard(page);
    await page.goto("/painel");
    await page
      .getByRole("region", { name: section })
      .getByRole("link", { name: /Ver contratos/ })
      .click();
    await expect(page).toHaveURL(/\/contratos$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Contratos e avisos" }),
    ).toBeVisible();
  });
}

for (const role of ["MANAGER", "FINANCE"]) {
  test(`hides notices without accessible pending contracts for ${role}`, async ({
    page,
  }) => {
    await mockDashboard(page, role, []);
    await page.goto("/painel");
    const pending = page.getByRole("region", {
      name: "Pendências operacionais",
    });
    const contractsCell = pending
      .getByText("Contratos para avisar", { exact: true })
      .locator("..");
    await expect(contractsCell).toContainText(
      role === "MANAGER" ? "Nenhum aviso pendente" : "Indisponível no momento",
    );
    await expect(
      page.getByRole("region", { name: "Avisos que pedem ação" }),
    ).toHaveCount(0);
    if (role === "FINANCE")
      await expect(contractsCell.getByRole("link")).toHaveCount(0);
  });
}

for (const activation of ["click", "keyboard"] as const) {
  test(`opens overdue customers from the pending cell by ${activation}`, async ({
    page,
  }) => {
    await mockDashboard(page);
    await page.goto("/painel");
    const shortcut = page
      .getByRole("region", { name: "Pendências operacionais" })
      .getByRole("button", { name: /Ver clientes em atraso/ });
    if (activation === "click") await shortcut.click();
    else {
      await shortcut.focus();
      await page.keyboard.press("Enter");
    }

    await expect(
      page.getByRole("tab", { name: "Clientes em atraso" }),
    ).toHaveAttribute("aria-selected", "true");
    await expect(
      page.getByRole("table", { name: "Clientes em atraso" }),
    ).toBeVisible();
    await expect(
      page.getByRole("region", { name: "Avisos que pedem ação" }),
    ).toBeVisible();
  });
}
