import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

import {
  riskList,
  savedContact,
} from "../src/features/churn-risk/__tests__/fixtures";
import { waitForSettledAnimations } from "./support/settled-animations";

for (const width of [1280, 390]) {
  test.describe(`churn risk at ${width} px`, () => {
    test.use({ viewport: { width, height: 850 } });

    test("registers and undoes contact with an accessible list and counter", async ({
      page,
    }) => {
      let contact: typeof savedContact | null = null;
      await page.route("**/api/v1/**", async (route) => {
        const pathname = new URL(route.request().url()).pathname;
        const method = route.request().method();
        const headers = {
          "access-control-allow-origin": new URL(page.url()).origin,
          "access-control-allow-credentials": "true",
          "access-control-allow-headers": "content-type",
          "access-control-allow-methods": "GET, POST, DELETE, OPTIONS",
        };
        if (method === "OPTIONS") {
          return route.fulfill({ status: 204, headers });
        }
        if (pathname.endsWith("/auth/me")) {
          return route.fulfill({
            headers,
            json: {
              id: "3f0c8a52-6d1e-4b7a-9c43-2a5e8f1b7d90",
              name: "Fernanda Cavalcanti",
              email: "manager@example.test",
              role: "MANAGER",
              erpSellerName: null,
            },
          });
        }
        if (pathname.endsWith("/sync/status")) {
          return route.fulfill({
            headers,
            json: {
              lastSuccessfulSyncAt: "2026-11-27T17:05:00.000Z",
              running: false,
              erpAvailable: true,
            },
          });
        }
        if (pathname.endsWith("/churn-risk/C0016/contacted")) {
          if (method === "POST") {
            contact = savedContact;
            return route.fulfill({ headers, json: contact });
          }
          if (method === "DELETE") {
            contact = null;
            return route.fulfill({ status: 204, headers });
          }
        }
        const customer = riskList.items[0];
        if (pathname.endsWith(`/customers/${customer.customerId}`)) {
          return route.fulfill({
            headers,
            json: {
              id: customer.customerId,
              erpId: customer.customerCode,
              name: customer.customerName,
              cnpj: "46042350000111",
              city: "Natal",
              state: "RN",
              segment: customer.segment,
              status: "ACTIVE",
              seller: {
                id: "00000000-0000-4000-8000-000000000003",
                name: customer.seller.name,
              },
              erpSellerName: customer.seller?.name ?? null,
              credit: {
                limitCents: 5200000,
                openCents: 1052038,
                overdueCents: 0,
                availableCents: 4147962,
              },
              overdueReceivables: [],
              erpRefreshedAt: "2026-12-10T15:30:00.000Z",
              newOrder: { allowed: true, reason: null },
              risk: {
                band: customer.band,
                mainReason: customer.mainReason,
                calculatedAt: customer.calculatedAt,
              },
            },
          });
        }
        if (pathname.endsWith("/churn-risk")) {
          return route.fulfill({
            headers,
            json: {
              ...riskList,
              items: riskList.items.map((row) =>
                row.customerCode === "C0016" ? { ...row, contact } : row,
              ),
            },
          });
        }
        return route.fulfill({ status: 404, headers, json: { status: 404 } });
      });

      await page.goto("/clientes-em-risco");
      const table = page.getByRole("table", { name: "Clientes em risco" });
      const row = table.getByRole("row", { name: /Instaladora Garanhuns/ });
      const counter = page.getByRole("region", { name: "Já contatados" });
      await expect(table).toBeVisible();
      await expect(
        page.locator(".shell-header").getByRole("button", {
          name: /^(ERP sincronizado em|Sincronizado com o ERP em) /,
        }),
      ).toBeVisible();
      const heading = page.getByRole("heading", {
        name: "Clientes com risco de perda",
      });
      await expect(heading).toBeVisible();
      const search = page.getByRole("searchbox", { name: "Buscar cliente" });
      const tableHeader = (await heading.boundingBox())!;
      const toolbar = (await search.boundingBox())!;
      expect(tableHeader.y + tableHeader.height).toBeLessThan(toolbar.y);
      await expect(search.locator("..").locator("svg")).toBeVisible();
      await expect(
        row.getByRole("cell", { name: riskList.items[0].mainReason }),
      ).toHaveCSS("font-weight", "400");
      for (const label of ["Alto", "Médio"]) {
        await expect(
          table
            .getByRole("cell", { name: label, exact: true })
            .locator('[aria-hidden="true"]'),
        ).toBeVisible();
      }
      await expect(counter.getByText("0", { exact: true })).toBeVisible();
      await row.getByRole("button", { name: "Vendedor já ligou" }).click();
      await expect(page).toHaveURL(/\/clientes-em-risco$/);
      await expect(counter.getByText("1", { exact: true })).toBeVisible();
      await expect(row.getByText(/Contato registrado/i)).toBeVisible();
      await expect(
        row.getByText(/26\/11\/2026.*Fernanda Cavalcanti/),
      ).toBeVisible();

      await waitForSettledAnimations(page);
      const scan = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      expect(scan.violations).toEqual([]);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      ).toBe(true);

      await row.getByRole("button", { name: "Desfazer" }).press("Enter");
      await expect(counter.getByText("0", { exact: true })).toBeVisible();
      await expect(
        row.getByRole("button", { name: "Vendedor já ligou" }),
      ).toBeVisible();

      const riskReason = row.getByRole("cell", {
        name: riskList.items[0].mainReason,
      });
      await riskReason.hover();
      await expect(row).toHaveCSS("background-color", "rgb(255, 250, 238)");
      await riskReason.click();
      await expect(page).toHaveURL(/\/clientes\/[^/]+$/);
      const menu = page.getByRole("navigation", { name: "Menu principal" });
      await expect(
        menu.getByRole("link", { name: "Clientes", exact: true }),
      ).toHaveAttribute("aria-current", "page");
      await expect(
        page.getByRole("heading", { name: /Instaladora Garanhuns/ }),
      ).toBeVisible();
      await expect(page.getByText("Nenhum título vencido.")).toBeVisible();
      await expect(
        page.getByRole("link", { name: "Novo pedido" }),
      ).toBeVisible();

      await waitForSettledAnimations(page);
      const detailScan = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      expect(detailScan.violations).toEqual([]);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      ).toBe(true);
    });
  });
}
