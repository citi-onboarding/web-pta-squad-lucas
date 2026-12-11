import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

import { waitingOrders } from "../src/features/finance-queue/__tests__/fixtures";
import { waitForSettledAnimations } from "./support/settled-animations";

const wcag = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

for (const width of [1280, 390]) {
  test.describe(`finance queue at ${width} px`, () => {
    test.use({ viewport: { width, height: 850 } });

    test("lists the waiting orders and rejects one with an accessible dialog", async ({
      page,
    }) => {
      let orders = [...waitingOrders];
      const rejections: unknown[] = [];
      await page.route("**/api/v1/**", async (route) => {
        const pathname = new URL(route.request().url()).pathname;
        const method = route.request().method();
        const headers = {
          "access-control-allow-origin": new URL(page.url()).origin,
          "access-control-allow-credentials": "true",
          "access-control-allow-headers": "content-type",
          "access-control-allow-methods": "GET, POST, OPTIONS",
        };
        if (method === "OPTIONS") {
          return route.fulfill({ status: 204, headers });
        }
        if (pathname.endsWith("/auth/me")) {
          return route.fulfill({
            headers,
            json: {
              id: "30000000-0000-4000-8000-000000000009",
              name: "Sérgio Barros",
              email: "finance@example.test",
              role: "FINANCE",
              erpSellerName: null,
            },
          });
        }
        if (pathname.endsWith("/sync/status")) {
          return route.fulfill({
            headers,
            json: {
              lastSuccessfulSyncAt: "2026-12-09T12:00:00.000Z",
              running: false,
              erpAvailable: true,
            },
          });
        }
        if (pathname.endsWith("/orders/finance-queue")) {
          return route.fulfill({ headers, json: { orders } });
        }
        if (method === "POST" && pathname.endsWith("/approve")) {
          const id = pathname.split("/").at(-2);
          orders = orders.filter((order) => order.id !== id);
          return route.fulfill({
            headers,
            json: {
              orderId: id,
              status: "SENT_TO_ERP",
              erpOrderNumber: 70001,
            },
          });
        }
        if (method === "POST" && pathname.endsWith("/reject")) {
          const id = pathname.split("/").at(-2);
          rejections.push(route.request().postDataJSON());
          orders = orders.filter((order) => order.id !== id);
          return route.fulfill({
            headers,
            json: {
              orderId: id,
              status: "REJECTED",
              rejectionReason: "Cliente com títulos vencidos",
            },
          });
        }
        return route.fulfill({ status: 404, headers, json: {} });
      });

      await page.goto("/financeiro/fila");

      const first = page.getByRole("article", { name: "Mercado Sol" });
      await expect(first).toBeVisible();
      await expect(first).toContainText("Cliente paga na sexta");
      await expect(first).toContainText(/Excedente\s*R\$\s*5\.000,00/);

      await waitForSettledAnimations(page);
      const listScan = await new AxeBuilder({ page }).withTags(wcag).analyze();
      expect(listScan.violations).toEqual([]);

      await first.getByRole("button", { name: "Recusar" }).click();
      const dialog = page.getByRole("dialog", { name: "Recusar pedido" });
      await expect(dialog).toBeVisible();
      await dialog
        .getByLabel("Motivo da recusa")
        .fill("Cliente com títulos vencidos");

      await waitForSettledAnimations(page);
      const dialogScan = await new AxeBuilder({ page })
        .withTags(wcag)
        .analyze();
      expect(dialogScan.violations).toEqual([]);

      await dialog.getByRole("button", { name: "Recusar pedido" }).click();
      await expect(page.getByText(/Pedido recusado/)).toBeVisible();
      await expect(first).toHaveCount(0);
      expect(rejections).toEqual([{ reason: "Cliente com títulos vencidos" }]);

      // The next waiting order is approved and follows the ERP send screen.
      await page.getByRole("button", { name: "Aprovar" }).click();
      const approval = page.getByRole("dialog", { name: "Aprovar pedido" });
      await expect(approval).toContainText("Excedente de crédito");
      await waitForSettledAnimations(page);
      const approvalScan = await new AxeBuilder({ page })
        .withTags(wcag)
        .analyze();
      expect(approvalScan.violations).toEqual([]);

      await approval
        .getByRole("button", { name: "Aprovar e enviar ao ERP" })
        .click();
      await expect(
        page.getByText("Pedido registrado com sucesso"),
      ).toBeVisible();
      await waitForSettledAnimations(page);
      const sendScan = await new AxeBuilder({ page }).withTags(wcag).analyze();
      expect(sendScan.violations).toEqual([]);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      ).toBe(true);
    });

    test("resends an approved order that did not reach the ERP", async ({
      page,
    }) => {
      const approved = {
        ...waitingOrders[0]!,
        status: "SEND_ERROR",
        nextAction: "retry-send",
      };
      let orders = [approved];
      const approvals: string[] = [];
      await page.route("**/api/v1/**", async (route) => {
        const pathname = new URL(route.request().url()).pathname;
        const method = route.request().method();
        const headers = {
          "access-control-allow-origin": new URL(page.url()).origin,
          "access-control-allow-credentials": "true",
          "access-control-allow-headers": "content-type",
          "access-control-allow-methods": "GET, POST, OPTIONS",
        };
        if (method === "OPTIONS") {
          return route.fulfill({ status: 204, headers });
        }
        if (pathname.endsWith("/auth/me")) {
          return route.fulfill({
            headers,
            json: {
              id: "30000000-0000-4000-8000-000000000009",
              name: "Sérgio Barros",
              email: "finance@example.test",
              role: "FINANCE",
              erpSellerName: null,
            },
          });
        }
        if (pathname.endsWith("/sync/status")) {
          return route.fulfill({
            headers,
            json: {
              lastSuccessfulSyncAt: "2026-12-09T12:00:00.000Z",
              running: false,
              erpAvailable: true,
            },
          });
        }
        if (pathname.endsWith("/orders/finance-queue")) {
          return route.fulfill({ headers, json: { orders } });
        }
        if (method === "POST" && pathname.endsWith("/approve")) {
          const id = pathname.split("/").at(-2)!;
          approvals.push(id);
          orders = [];
          return route.fulfill({
            headers,
            json: {
              orderId: id,
              status: "SENT_TO_ERP",
              erpOrderNumber: 70002,
              nextAction: "none",
            },
          });
        }
        return route.fulfill({ status: 404, headers, json: {} });
      });

      await page.goto("/financeiro/fila");

      const detail = page.getByRole("article", { name: "Mercado Sol" });
      await expect(detail).toContainText(
        "Pedido aprovado, mas ainda não chegou ao ERP.",
      );
      await expect(page.getByText("Erro de envio")).toBeVisible();
      await expect(detail.getByRole("button", { name: "Aprovar" })).toHaveCount(
        0,
      );
      await waitForSettledAnimations(page);
      const listScan = await new AxeBuilder({ page }).withTags(wcag).analyze();
      expect(listScan.violations).toEqual([]);

      await detail.getByRole("button", { name: "Tentar de novo" }).click();
      await expect(
        page.getByText("Pedido registrado com sucesso"),
      ).toBeVisible();
      expect(approvals).toEqual([waitingOrders[0]!.id]);
      await waitForSettledAnimations(page);
      const sendScan = await new AxeBuilder({ page }).withTags(wcag).analyze();
      expect(sendScan.violations).toEqual([]);
    });
  });
}
