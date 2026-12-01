import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

// Simulated API: these tests prove nothing about cookies, CORS or the backend.
async function mockApi(page: Page, role: string) {
  await page.route("**/api/v1/**", async (route) => {
    const url = route.request().url();
    const headers = {
      "access-control-allow-origin": new URL(page.url()).origin,
      "access-control-allow-credentials": "true",
    };

    if (url.endsWith("/sync/status")) {
      await route.fulfill({
        headers,
        json: {
          lastSuccessfulSyncAt: "2026-11-27T17:05:00.000Z",
          running: false,
          erpAvailable: true,
        },
      });
    } else if (url.endsWith("/auth/me")) {
      await route.fulfill({
        headers,
        json: {
          id: "3f0c8a52-6d1e-4b7a-9c43-2a5e8f1b7d90",
          name: "Maria Fernanda de Albuquerque Cavalcanti",
          email: "user@example.com",
          role,
          erpSellerName: null,
        },
      });
    } else {
      await route.fulfill({ headers, json: [] });
    }
  });
}

async function expectFits(page: Page) {
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    ),
  ).toBeLessThanOrEqual(0);

  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();

  expect(violations).toEqual([]);
}

const pages = [
  { role: "SELLER", path: "/clientes", heading: "Clientes" },
  { role: "MANAGER", path: "/contratos", heading: "Contratos de fornecimento" },
  { role: "FINANCE", path: "/financeiro/fila", heading: "Fila do financeiro" },
  { role: "ADMIN", path: "/usuarios", heading: "Usuários" },
  { role: "ADMIN", path: "/sincronizacao", heading: "Sincronização com o ERP" },
  {
    role: "SELLER",
    path: "/usuarios",
    heading: "Você não tem acesso a esta página",
  },
];

for (const width of [1440, 900, 390]) {
  for (const { role, path, heading } of pages) {
    test(`frames ${path} for ${role} at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.emulateMedia({ colorScheme: "dark" });
      await mockApi(page, role);
      await page.goto(path);

      await expect(page.getByRole("heading", { name: heading })).toBeVisible();

      const menu = page.getByRole("navigation", { name: "Menu principal" });

      for (const link of await menu.getByRole("link").all()) {
        await expect(link).toBeInViewport();
      }
      await expect(menu.getByRole("button", { name: "Sair" })).toBeInViewport();
      await expect(page.getByRole("img", { name: "DistriLux" })).toBeVisible();

      const nav = (await menu.boundingBox())!;
      const title = (await page
        .getByRole("heading", { name: heading })
        .boundingBox())!;

      // Beside the content on wide screens, above it on narrow ones.
      if (width > 860) expect(title.x).toBeGreaterThan(nav.x + nav.width);
      else expect(title.y).toBeGreaterThan(nav.y + nav.height);

      await expect(page.locator("body")).toHaveCSS(
        "background-color",
        "rgb(244, 246, 250)",
      );
      await expectFits(page);
    });
  }
}

test("offers no demo in the normal build", async ({ page }) => {
  await page.route("**/api/v1/**", (route) =>
    route.fulfill({
      status: 401,
      headers: {
        "access-control-allow-origin": new URL(page.url()).origin,
        "access-control-allow-credentials": "true",
      },
      json: { title: "Unauthorized", status: 401 },
    }),
  );
  await page.goto("/entrar");

  await expect(page.getByRole("button", { name: "Entrar" })).toBeVisible();
  await expect(page.getByRole("switch")).toHaveCount(0);
});
