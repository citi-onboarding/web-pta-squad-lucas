import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

import {
  allowed,
  creditDraft,
  insufficient,
} from "../src/features/orders/__tests__/credit-fixtures";
import {
  firstDraft,
  portfolio,
  sellerId,
} from "../src/features/orders/__tests__/fixtures";
import { snapshot } from "../src/features/orders/__tests__/send-fixtures";

const seller = {
  id: sellerId,
  name: "Test User",
  email: "user@example.com",
  role: "SELLER",
  erpSellerName: "TEST SELLER",
};

const editorPath = `/pedidos/${firstDraft.id}/editar`;
const releaseText = /Crédito liberado/;
const excessWords = /exced|acima do|ultrapass/i;

// Simulated API: each save answers with the next queued draft and keeps it.
async function mockApi(
  page: Page,
  initial: ReturnType<typeof creditDraft>,
  saveResponses: ReturnType<typeof creditDraft>[],
) {
  const api = { current: initial, replacements: [] as unknown[] };

  await page.route("**/api/v1/**", async (route) => {
    const request = route.request();
    const { pathname } = new URL(request.url());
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

    // The draft belongs to a customer of the seller's linked portfolio.
    const linked = portfolio.customerIds.includes(api.current.customerId);

    if (linked && pathname.endsWith(`/orders/${firstDraft.id}/items`)) {
      api.replacements.push(request.postDataJSON());
      api.current = saveResponses.shift() ?? api.current;

      return answer(api.current);
    }

    if (linked && pathname.endsWith(`/orders/${firstDraft.id}/send`)) {
      return answer(snapshot());
    }

    if (linked && pathname.endsWith(`/orders/${firstDraft.id}`)) {
      return answer(api.current);
    }

    return answer({ status: 404 }, 404);
  });

  return api;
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

// A decision announced to assistive technology, with the given text.
function announced(page: Page, text: RegExp) {
  return page
    .locator('[role="status"], [role="alert"], [aria-live]')
    .filter({ hasText: text });
}

// Reaches the quantity field by keyboard only, changes it and commits.
async function saveQuantityByKeyboard(page: Page, value: string) {
  const quantity = page.getByRole("spinbutton", { name: /Sample Soap/ });
  await expect(quantity).toBeVisible();

  for (let presses = 0; presses < 30; presses += 1) {
    if (await quantity.evaluate((node) => node === document.activeElement)) {
      break;
    }

    await page.keyboard.press("Tab");
  }

  await expect(quantity).toBeFocused();
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.type(value);
  await page.keyboard.press("Enter");
}

test.use({ viewport: { width: 390, height: 800 } });

test("shows the credit release at 390 px", async ({ page }) => {
  await mockApi(page, creditDraft(3, 2000, allowed), []);
  await page.goto(editorPath);
  await expect(page.getByRole("spinbutton")).toBeVisible();
  await expectUsableAtViewport(page);

  await expect(announced(page, releaseText)).toBeVisible();
  await expect(
    page.getByRole("button", { name: /enviar ao erp/i }),
  ).toBeVisible();
});

test("blocks by amount and recovers through keyboard saves at 390 px", async ({
  page,
}) => {
  const api = await mockApi(page, creditDraft(3, 2000, allowed), [
    creditDraft(5, 2000, insufficient(500)),
    creditDraft(4, 2000, allowed),
  ]);
  await page.goto(editorPath);

  await saveQuantityByKeyboard(page, "5");

  const excess = announced(page, excessWords);
  await expect(excess).toBeVisible();
  await expect(page.getByText(/R\$\s*25,00/).first()).toBeVisible();
  await expect(page.getByText(/R\$\s*20,00/).first()).toBeVisible();
  // The unit price is also R$ 5,00, so the excess is matched with its label.
  await expect(
    page
      .getByText(/(exced|acima|ultrapass)\D{0,60}R\$\s*5,00/i)
      .or(page.getByText(/R\$\s*5,00\D{0,60}(exced|acima|ultrapass)/i)),
  ).toBeVisible();
  await expectUsableAtViewport(page);

  await page.reload();
  await expect(excess).toBeVisible();

  await saveQuantityByKeyboard(page, "4");

  await expect(announced(page, releaseText)).toBeVisible();
  await expect(excess).toHaveCount(0);
  expect(api.replacements).toHaveLength(2);
  await expectUsableAtViewport(page);
});

test("explains a customer status block at 390 px and keeps saving", async ({
  page,
}) => {
  const decision = {
    kind: "customer-not-active",
    customerStatus: "INACTIVE",
  } as const;
  const api = await mockApi(page, creditDraft(3, 1200, decision), [
    creditDraft(4, 1200, decision),
  ]);
  await page.goto(editorPath);

  await saveQuantityByKeyboard(page, "4");

  await expect(page.getByText("Alterações salvas")).toBeVisible();
  expect(api.replacements).toHaveLength(1);
  await expectUsableAtViewport(page);
  await expect(
    announced(page, /(cliente|status|situação)[^.]{0,60}inativ/i),
  ).toBeVisible();
  await expect(page.getByText(releaseText)).toHaveCount(0);
});
