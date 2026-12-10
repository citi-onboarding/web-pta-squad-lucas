import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

import {
  firstDraft,
  sellerId,
} from "../src/features/orders/__tests__/fixtures";
import {
  afterPriceChange,
  beforePriceChange,
  confirmationId,
  erpOrderNumber,
  loadedRevision,
  nextRevision,
  pendingReview,
  priceChange,
  problemBody,
  refused,
  retryable,
  sendDraft,
  sent,
  snapshot,
  uncertain,
} from "../src/features/orders/__tests__/send-fixtures";
import type { Snapshot } from "../src/features/orders/__tests__/send-fixtures";
import { waitForSettledAnimations } from "./support/settled-animations";

const seller = {
  id: sellerId,
  name: "Test User",
  email: "user@example.com",
  role: "SELLER",
  erpSellerName: "TEST SELLER",
};

type Reply = { json: object; status?: number };
type State = { draft: object; snapshot: Snapshot };

// Simulated API; each POST consumes the next queued answer.
async function mockApi(
  page: Page,
  state: State,
  answers: ((state: State) => Reply)[],
) {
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
    const reply = ({ json, status = 200 }: Reply) =>
      route.fulfill({ json, status, headers });

    if (request.method() === "OPTIONS") {
      return route.fulfill({ status: 204, headers });
    }

    if (pathname.endsWith("/auth/me")) {
      return reply({ json: seller });
    }

    if (pathname.endsWith(`/orders/${firstDraft.id}/send`)) {
      if (request.method() === "POST") {
        posts.push(request.postDataJSON());
        const answer = answers.shift();

        return reply(answer?.(state) ?? { json: {}, status: 500 });
      }

      return reply({ json: state.snapshot });
    }

    if (pathname.endsWith(`/orders/${firstDraft.id}`)) {
      return reply(
        state.snapshot.status === "DRAFT"
          ? { json: state.draft }
          : { json: problemBody("order-not-editable"), status: 409 },
      );
    }

    return reply({ json: { status: 404 }, status: 404 });
  });

  return posts;
}

const accept =
  (next: Snapshot) =>
  (state: State): Reply => {
    state.snapshot = next;

    return { json: next };
  };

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

async function activateByKeyboard(page: Page, button: Locator) {
  await expect(button).toBeVisible();
  await button.focus();
  await page.keyboard.press("Enter");
}

function announced(page: Page, text: string | RegExp) {
  return page
    .locator('[role="status"], [role="alert"], [aria-live]')
    .filter({ hasText: text });
}

test.use({ viewport: { width: 390, height: 800 } });

test("reviews changed prices by keyboard at 390 px", async ({ page }) => {
  const posts = await mockApi(
    page,
    { draft: beforePriceChange, snapshot: snapshot() },
    [
      (state) => {
        state.draft = afterPriceChange;
        state.snapshot = pendingReview;

        return {
          json: problemBody("order-price-changed", { priceChange }),
          status: 409,
        };
      },
      accept({ ...sent, reviewedTotalCents: 2400, erpTotalCents: 2400 }),
    ],
  );
  await page.goto(`/pedidos/${firstDraft.id}/editar`);

  await activateByKeyboard(
    page,
    page.getByRole("button", { name: /enviar ao erp/i }),
  );

  const dialog = page.getByRole("dialog", { name: /Preços mudaram no ERP/ });
  await expect(dialog).toContainText("Antes");
  await expect(dialog).toContainText("Agora");
  await expect(dialog).toContainText(/R\$\s*24,00/);
  await expectUsableAtViewport(page);

  // Dismissing the review approves nothing and survives a reload.
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await page.reload();
  await expect(dialog).toBeVisible();
  expect(posts).toEqual([{ draftRevision: loadedRevision }]);

  await activateByKeyboard(
    page,
    dialog.getByRole("button", { name: "Confirmar novos preços e enviar" }),
  );

  await expect(announced(page, String(erpOrderNumber)).first()).toBeVisible();
  await expect(page.getByRole("main")).toContainText(
    /Total final no ERP\s*R\$\s*24,00/,
  );
  expect(posts[1]).toEqual({
    draftRevision: nextRevision,
    priceConfirmationId: confirmationId,
  });
  await expectUsableAtViewport(page);
});

test("recovers a failed and uncertain send at 390 px", async ({ page }) => {
  const posts = await mockApi(page, { draft: sendDraft, snapshot: retryable }, [
    (state) => {
      state.snapshot = uncertain;

      return {
        json: problemBody("order-send-uncertain", {}, 503),
        status: 503,
      };
    },
    accept(sent),
  ]);
  const retry = page.getByRole("button", { name: "Tentar de novo" });
  await page.goto(`/pedidos/${firstDraft.id}/editar`);
  await expect(announced(page, /Erro de envio/).first()).toBeVisible();
  await expectUsableAtViewport(page);

  await activateByKeyboard(page, retry);

  await expect(
    announced(page, /Não foi possível confirmar o envio ao ERP/).first(),
  ).toBeVisible();
  await expectUsableAtViewport(page);

  await activateByKeyboard(page, retry);

  await expect(announced(page, String(erpOrderNumber)).first()).toBeVisible();
  await expect(page.getByRole("main")).toContainText(
    /Total final no ERP\s*R\$\s*15,00/,
  );
  expect(posts).toEqual([{}, {}]);
  await expectUsableAtViewport(page);
});

test("sends the saved draft by keyboard at 390 px", async ({ page }) => {
  const posts = await mockApi(
    page,
    { draft: sendDraft, snapshot: snapshot() },
    [accept({ ...sent, erpTotalCents: 1650, erpPriceDiffers: true })],
  );
  await page.goto(`/pedidos/${firstDraft.id}/editar`);

  await activateByKeyboard(
    page,
    page.getByRole("button", { name: /enviar ao erp/i }),
  );

  await expect(announced(page, String(erpOrderNumber)).first()).toBeVisible();
  const main = page.getByRole("main");
  await expect(main).toContainText(/Total final no ERP\s*R\$\s*16,50/);
  await expect(main).toContainText(/Total revisado:\s*R\$\s*15,00/);
  await expect(main).toContainText(/Diferença:\s*\+\s*R\$\s*1,50/);
  await expect(page.getByRole("spinbutton")).toHaveCount(0);
  expect(posts).toEqual([{ draftRevision: loadedRevision }]);
  await expectUsableAtViewport(page);
});

const retryNote =
  "O pedido não foi criado no ERP. Tentar de novo usa a mesma chave de envio: não duplica.";

test("shows status chips and the retry note at 390 px", async ({ page }) => {
  await mockApi(page, { draft: sendDraft, snapshot: retryable }, [
    (state) => {
      state.snapshot = uncertain;

      return {
        json: problemBody("order-send-uncertain", {}, 503),
        status: 503,
      };
    },
    accept(sent),
  ]);
  const main = page.getByRole("main");
  const retry = page.getByRole("button", { name: "Tentar de novo" });
  await page.goto(`/pedidos/${firstDraft.id}/editar`);

  await expect(main.getByText("Erro de envio", { exact: true })).toBeVisible();
  await expect(main.getByText(retryNote)).toBeVisible();
  await expectUsableAtViewport(page);

  await activateByKeyboard(page, retry);

  await expect(main.getByText("Erro de envio", { exact: true })).toBeVisible();
  await expect(
    main.getByText(/Não foi possível confirmar o envio ao ERP/),
  ).toBeVisible();
  await expect(main.getByText(retryNote)).toBeHidden();
  await expectUsableAtViewport(page);

  await activateByKeyboard(page, retry);

  await expect(
    main.getByText("Pedido registrado com sucesso", { exact: true }),
  ).toBeVisible();
  await expect(main).toContainText(String(erpOrderNumber));
  await expectUsableAtViewport(page);
});

test("explains an ERP refusal and sends again at 390 px", async ({ page }) => {
  const reasons = [
    { code: "quantity", productId: sendDraft.items[0]?.productId ?? null },
  ] as const;
  const posts = await mockApi(
    page,
    { draft: sendDraft, snapshot: snapshot() },
    [
      (state) => {
        state.snapshot = refused([...reasons]);

        return { json: problemBody("order-erp-refused", { reasons }) };
      },
      accept(sent),
    ],
  );
  await page.goto(`/pedidos/${firstDraft.id}/editar`);

  await activateByKeyboard(
    page,
    page.getByRole("button", { name: /enviar ao erp/i }),
  );

  const notice = announced(page, /O ERP recusou o pedido\./).first();
  await expect(notice).toContainText(
    /Motivo: a quantidade de .+ não foi aceita pelo ERP\./,
  );
  await expect(notice).toContainText("Ajuste o item e envie de novo.");
  await expect(page.getByRole("spinbutton")).toBeVisible();
  await expectUsableAtViewport(page);

  // The refusal survives a reload.
  await page.reload();
  await expect(
    announced(page, /O ERP recusou o pedido\./).first(),
  ).toBeVisible();

  await activateByKeyboard(
    page,
    page.getByRole("button", { name: /enviar ao erp/i }),
  );

  await expect(announced(page, String(erpOrderNumber)).first()).toBeVisible();
  expect(posts).toHaveLength(2);
});

test("follows a recovery after a reload at 390 px", async ({ page }) => {
  const state: State = {
    draft: sendDraft,
    snapshot: { ...uncertain, nextAction: "wait" },
  };
  const posts = await mockApi(page, state, []);
  const main = page.getByRole("main");
  const progress = main.getByText("Consultando o ERP", { exact: true });
  const retry = page.getByRole("button", { name: "Tentar de novo" });
  await page.goto(`/pedidos/${firstDraft.id}/editar`);
  await page.reload();

  await expect(progress).toBeVisible();
  await expect(retry).toBeHidden();
  await expectUsableAtViewport(page);

  state.snapshot = sent;

  await expect(
    main.getByText("Pedido registrado com sucesso", { exact: true }),
  ).toBeVisible();
  await expect(main).toContainText(String(erpOrderNumber));
  await expect(progress).toBeHidden();
  expect(posts).toEqual([]);
  await expectUsableAtViewport(page);
});

test("explains a rate-limited send by keyboard at 390 px", async ({ page }) => {
  const posts = await mockApi(
    page,
    { draft: sendDraft, snapshot: snapshot() },
    [
      () => ({
        json: problemBody("order-send-rate-limited", {}, 429),
        status: 429,
      }),
    ],
  );
  const main = page.getByRole("main");
  const send = page.getByRole("button", { name: /enviar ao erp/i });
  await page.goto(`/pedidos/${firstDraft.id}/editar`);

  await activateByKeyboard(page, send);

  await expect(
    announced(page, /Muitas tentativas em pouco tempo/).first(),
  ).toBeVisible();
  await expect(main).toContainText("Erro de envio");
  await expect(main.getByText(/concluir a verificação/)).toBeHidden();
  await expect(send).toBeVisible();
  expect(posts).toHaveLength(1);
  await expectUsableAtViewport(page);
});

test("shows what finance will judge in an accessible forward dialog at 390 px", async ({
  page,
}) => {
  await mockApi(
    page,
    {
      draft: {
        ...sendDraft,
        availableCreditCents: sendDraft.totalCents - 600,
        creditDecision: { kind: "insufficient-credit", excessCents: 600 },
      },
      snapshot: snapshot(),
    },
    [],
  );
  await page.goto(`/pedidos/${firstDraft.id}/editar`);

  await activateByKeyboard(
    page,
    page.getByRole("button", { name: "Encaminhar ao financeiro" }),
  );

  const dialog = page.getByRole("dialog", { name: "Encaminhar ao financeiro" });
  await expect(dialog).toContainText(sendDraft.customer.name);
  await expect(dialog).toContainText(/Excedente de crédito\s*R\$\s*6,00/);
  await expect(dialog.getByLabel(/justificativa/i)).toBeFocused();
  await expectUsableAtViewport(page);
});
