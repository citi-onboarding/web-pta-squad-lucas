import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

import {
  allowed,
  creditDraft,
} from "../src/features/orders/__tests__/credit-fixtures";
import {
  firstDraft,
  sellerId,
} from "../src/features/orders/__tests__/fixtures";

const seller = {
  id: sellerId,
  name: "Test User",
  email: "user@example.com",
  role: "SELLER",
  erpSellerName: "TEST SELLER",
};

// Simulated API: each credit check answers with the next queued result.
async function mockApi(page: Page, results: object[]) {
  const checks: (string | null)[] = [];

  await page.route("**/api/v1/**", async (route) => {
    const request = route.request();
    const { pathname, searchParams } = new URL(request.url());
    const headers = {
      "access-control-allow-origin": new URL(page.url()).origin,
      "access-control-allow-credentials": "true",
      "access-control-allow-headers": "content-type",
      "access-control-allow-methods": "GET, POST, PUT",
    };
    const answer = (json: unknown, status = 200) =>
      route.fulfill({ json, status, headers });

    if (request.method() === "OPTIONS") {
      return route.fulfill({ status: 204, headers });
    }

    if (pathname.endsWith("/auth/me")) {
      return answer(seller);
    }

    if (pathname.endsWith(`/orders/${firstDraft.id}/credit-check`)) {
      checks.push(searchParams.get("source"));

      return answer(results.shift() ?? { kind: "unavailable" });
    }

    if (pathname.endsWith(`/orders/${firstDraft.id}`)) {
      return answer(creditDraft(3, 2000, allowed));
    }

    return answer({ status: 404 }, 404);
  });

  return checks;
}

async function expectUsableAtViewport(page: Page) {
  const accessibility = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();

  expect(accessibility.violations).toEqual([]);
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    ),
  ).toBe(false);
}

function announced(page: Page, text: RegExp) {
  return page
    .locator('[role="status"], [role="alert"], [aria-live]')
    .filter({ hasText: text });
}

async function sendByKeyboard(page: Page) {
  const button = page.getByRole("button", { name: /enviar ao erp/i });
  await expect(button).toBeVisible();
  await button.focus();
  await page.keyboard.press("Enter");
}

test.use({ viewport: { width: 390, height: 800 } });

const cases = [
  {
    name: "confirms the credit",
    result: { kind: "allowed" },
    texts: [/Crédito confirmado no ERP/, /ainda não está disponível/],
  },
  {
    name: "blocks by the current limit",
    result: {
      kind: "insufficient-credit",
      totalCents: 1500,
      availableCreditCents: 900,
      excessCents: 600,
    },
    texts: [/envio bloqueado/i, /R\$\s*9,00/, /excedente\D{0,40}R\$\s*6,00/i],
  },
  {
    name: "blocks by the current customer status",
    result: { kind: "customer-not-active", customerStatus: "BLOCKED" },
    texts: [/envio bloqueado/i, /cliente[^.]{0,40}bloquead/i],
  },
];

for (const { name, result, texts } of cases) {
  test(`${name} by keyboard at 390 px`, async ({ page }) => {
    const checks = await mockApi(page, [result]);
    await page.goto(`/pedidos/${firstDraft.id}/editar`);

    await sendByKeyboard(page);

    for (const text of texts) {
      await expect(announced(page, text).first()).toBeVisible();
    }
    expect(checks).toEqual(["erp"]);
    await expectUsableAtViewport(page);
  });
}

test("recovers from an unavailable ERP at 390 px", async ({ page }) => {
  const checks = await mockApi(page, [
    { kind: "unavailable" },
    { kind: "allowed" },
  ]);
  await page.goto(`/pedidos/${firstDraft.id}/editar`);

  await sendByKeyboard(page);
  await expect(
    announced(page, /não foi possível conferir o crédito/i).first(),
  ).toBeVisible();
  await expectUsableAtViewport(page);

  await page.getByRole("button", { name: "Tentar novamente" }).click();

  await expect(
    announced(page, /Crédito confirmado no ERP/).first(),
  ).toBeVisible();
  expect(checks).toEqual(["erp", "erp"]);
});
