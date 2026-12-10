// Change s3-09-web-customer-refresh: refresh the card in a real browser, with the
// API stubbed. Customers and amounts are invented.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

import {
  appearances,
  chooseAppearance,
  expectAppearance,
} from "./support/appearance";
import { waitForSettledAnimations } from "./support/settled-animations";

const customerId = "00000000-0000-4000-8000-000000000001";
const name = "Construtora Maracatu Ltda";

const card = {
  id: customerId,
  erpId: "C0001",
  name,
  cnpj: "61636375000137",
  city: "Recife",
  state: "PE",
  segment: "Construção",
  status: "ACTIVE",
  seller: {
    id: "11111111-1111-4111-8111-111111111111",
    name: "Patrícia Lins",
  },
  erpSellerName: "PATRICIA LINS",
  credit: {
    limitCents: 1_000_000,
    openCents: 300_000,
    overdueCents: 200_000,
    availableCents: 500_000,
  },
  overdueReceivables: [
    {
      erpId: 101,
      installment: "1/3",
      amountCents: 200_000,
      dueDate: "2026-11-04",
      daysOverdue: 30,
    },
  ],
  erpRefreshedAt: "2026-12-10T15:30:00.000Z",
  newOrder: { allowed: true, reason: null },
  risk: null,
};

const refreshed = {
  ...card,
  credit: {
    limitCents: 1_000_000,
    openCents: 100_000,
    overdueCents: 0,
    availableCents: 900_000,
  },
  overdueReceivables: [],
  erpRefreshedAt: "2026-12-10T16:00:00.000Z",
};

type RefreshAnswer = { status: number; delayMs?: number };

async function mockApi(
  page: Page,
  { refresh = { status: 200 } as RefreshAnswer, role = "SELLER" } = {},
) {
  const refreshRequests: string[] = [];

  await page.route("**/api/v1/**", async (route) => {
    const { pathname } = new URL(route.request().url());
    const headers = {
      "access-control-allow-origin": new URL(page.url()).origin,
      "access-control-allow-credentials": "true",
      "access-control-allow-headers": "content-type",
    };
    const answer = (json: unknown, status = 200) =>
      route.fulfill({ status, headers, json });

    if (route.request().method() === "OPTIONS") {
      return route.fulfill({
        status: 204,
        headers: {
          ...headers,
          "access-control-allow-methods": "GET,POST,OPTIONS",
        },
      });
    }

    if (pathname.endsWith("/auth/me")) {
      return answer({
        id: "3f0c8a52-6d1e-4b7a-9c43-2a5e8f1b7d90",
        name: "Test User",
        email: "user@example.com",
        role,
        erpSellerName: role === "SELLER" ? "TEST SELLER" : null,
      });
    }

    if (pathname.endsWith("/sync/status")) {
      return answer({
        lastSuccessfulSyncAt: "2026-11-27T17:05:00.000Z",
        running: false,
        erpAvailable: true,
      });
    }

    if (pathname.endsWith(`/customers/${customerId}/refresh`)) {
      refreshRequests.push(route.request().method());

      if (refresh.delayMs) {
        await new Promise((resolve) => setTimeout(resolve, refresh.delayMs));
      }

      return answer(
        refresh.status === 200
          ? refreshed
          : {
              title: "Server title",
              detail: "SERVER DETAIL",
              message: "SERVER MESSAGE",
              status: refresh.status,
            },
        refresh.status,
      );
    }

    if (pathname.endsWith(`/customers/${customerId}`)) {
      return answer(card);
    }

    return answer({ status: 404 }, 404);
  });

  return refreshRequests;
}

async function expectAccessible(page: Page) {
  await waitForSettledAnimations(page);
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();

  expect(violations).toEqual([]);
}

async function openCard(page: Page) {
  await page.goto(`/clientes/${customerId}`);
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
}

const sideScroll = (page: Page) =>
  page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );

test("a seller refreshes the card and sees the new values and time", async ({
  page,
}) => {
  const requests = await mockApi(page);
  await openCard(page);
  await expect(page.getByText("R$ 5.000,00")).toBeVisible();

  await page.getByRole("button", { name: "Atualizar" }).click();

  await expect(page.getByText("R$ 9.000,00")).toBeVisible();
  await expect(page.getByText("R$ 5.000,00")).toHaveCount(0);
  await expect(page.getByText(/Dados do ERP lidos em/)).toContainText(
    /\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}/,
  );
  expect(requests).toEqual(["POST"]);
});

test("the action keeps the focus while it is unavailable and works by keyboard", async ({
  page,
}) => {
  await mockApi(page, { refresh: { status: 200, delayMs: 800 } });
  await openCard(page);
  const button = page.getByRole("button", { name: "Atualizar" });

  await button.focus();
  await page.keyboard.press("Enter");

  const pending = page.getByRole("button", { name: "Atualizando…" });
  await expect(pending).toHaveAttribute("aria-disabled", "true");
  await expect(pending).toBeFocused();
  await expect(page.getByText("R$ 9.000,00")).toBeVisible();
  await expect(page.getByRole("button", { name: "Atualizar" })).toBeFocused();
});

test("a failed refresh keeps the card and announces a safe message", async ({
  page,
}) => {
  await mockApi(page, { refresh: { status: 503 } });
  await openCard(page);

  await page.getByRole("button", { name: "Atualizar" }).click();

  const message = page
    .getByRole("region", { name: "Dados do ERP" })
    .getByRole("status")
    .filter({
      hasText: "Não foi possível atualizar agora. Mostrando dados de",
    });
  await expect(message).toBeVisible();
  await expect(page.getByText("R$ 5.000,00")).toBeVisible();
  await expect(page.getByText("SERVER MESSAGE")).toHaveCount(0);
  await expect(page.getByText("SERVER DETAIL")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Atualizar" })).toBeVisible();
});

for (const appearance of appearances)
  for (const width of [1280, 390]) {
    test.describe(`at ${width} px, ${appearance}`, () => {
      test.use({ viewport: { width, height: 844 } });

      for (const [label, refresh] of [
        ["at rest", undefined],
        ["after a 503", { status: 503 }],
        ["after a 404", { status: 404 }],
        ["after a 500", { status: 500 }],
      ] as const) {
        test(`the card ${label} fits and has no axe violation`, async ({
          page,
        }) => {
          await chooseAppearance(page, appearance);
          await mockApi(page, refresh ? { refresh } : {});
          await openCard(page);
          await expectAppearance(page, appearance);

          if (refresh) {
            await page.getByRole("button", { name: "Atualizar" }).click();
            await expect(
              page
                .getByRole("region", { name: "Dados do ERP" })
                .getByRole("status")
                .filter({ hasText: /\S/ }),
            ).toBeVisible();
          }

          expect(await sideScroll(page)).toBe(0);
          await expectAccessible(page);
        });
      }

      test("the pending state fits and has no axe violation", async ({
        page,
      }) => {
        await chooseAppearance(page, appearance);
        await mockApi(page, { refresh: { status: 200, delayMs: 3_000 } });
        await openCard(page);

        await page.getByRole("button", { name: "Atualizar" }).click();
        await expect(
          page.getByRole("button", { name: "Atualizando…" }),
        ).toBeVisible();

        expect(await sideScroll(page)).toBe(0);
        await expectAccessible(page);
      });
    });
  }
