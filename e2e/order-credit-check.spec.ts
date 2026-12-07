import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

import {
  firstDraft,
  sellerId,
} from "../src/features/orders/__tests__/fixtures";
import {
  problemBody,
  sendDraft,
  snapshot,
} from "../src/features/orders/__tests__/send-fixtures";
import { waitForSettledAnimations } from "./support/settled-animations";

const seller = {
  id: sellerId,
  name: "Test User",
  email: "user@example.com",
  role: "SELLER",
  erpSellerName: "TEST SELLER",
};

// Simulated API: the submission is refused by the current ERP credit.
async function mockApi(page: Page, creditDecision: object) {
  const posts: unknown[] = [];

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

    if (pathname.endsWith(`/orders/${firstDraft.id}/send`)) {
      if (request.method() === "POST") {
        posts.push(request.postDataJSON());

        return answer(
          problemBody("order-credit-blocked", { creditDecision }),
          409,
        );
      }

      return answer(snapshot());
    }

    if (pathname.endsWith(`/orders/${firstDraft.id}`)) {
      return answer(sendDraft);
    }

    return answer({ status: 404 }, 404);
  });

  return posts;
}

async function expectUsableAtViewport(page: Page) {
  await waitForSettledAnimations(page);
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
    name: "blocks by the current limit",
    creditDecision: {
      kind: "insufficient-credit",
      totalCents: 1500,
      availableCreditCents: 900,
      excessCents: 600,
    },
    texts: [/envio bloqueado/i, /R\$\s*9,00/, /excedente\D{0,40}R\$\s*6,00/i],
  },
  {
    name: "blocks by the current customer status",
    creditDecision: { kind: "customer-not-active", customerStatus: "BLOCKED" },
    texts: [/envio bloqueado/i, /cliente[^.]{0,40}bloquead/i],
  },
];

for (const { name, creditDecision, texts } of cases) {
  test(`${name} by keyboard at 390 px`, async ({ page }) => {
    const posts = await mockApi(page, creditDecision);
    await page.goto(`/pedidos/${firstDraft.id}/editar`);

    await sendByKeyboard(page);

    for (const text of texts) {
      if (
        text.source.startsWith("envio") ||
        text.source.startsWith("cliente")
      ) {
        await expect(announced(page, text).first()).toBeVisible();
      } else {
        await expect(
          page.getByRole("region", { name: "Resumo do pedido" }),
        ).toContainText(text);
      }
    }
    expect(posts).toHaveLength(1);
    await expectUsableAtViewport(page);
  });
}
