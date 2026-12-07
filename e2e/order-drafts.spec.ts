import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

import {
  catalog,
  customerId,
  firstDraft,
  replaceItems,
  secondDraft,
  sellerId,
  sponge,
  summarize,
  withCredit,
} from "../src/features/orders/__tests__/fixtures";
import { snapshot } from "../src/features/orders/__tests__/send-fixtures";
import { waitForSettledAnimations } from "./support/settled-animations";

const seller = {
  id: sellerId,
  name: "Test User",
  email: "user@example.com",
  role: "SELLER",
  erpSellerName: "TEST SELLER",
};

// Simulated API that keeps the second draft's saved items across reloads.
async function mockApi(page: Page) {
  const api = {
    orderMethods: [] as string[],
    replacements: [] as unknown[],
    saved: secondDraft,
  };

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

    if (pathname.endsWith("/products")) {
      const term = (searchParams.get("q") ?? "").toLowerCase();

      return answer({
        products: term
          ? catalog.filter(({ erpId, description }) =>
              `${erpId} ${description}`.toLowerCase().includes(term),
            )
          : [],
      });
    }

    if (pathname.includes("/orders")) {
      api.orderMethods.push(request.method());
    }

    if (pathname.endsWith("/orders")) {
      return answer({
        orders: [summarize(firstDraft), summarize(api.saved)],
      });
    }

    // Every draft here still waits for its first submission.
    if (pathname.endsWith("/send")) {
      return answer(snapshot({ orderId: pathname.split("/").at(-2) }));
    }

    if (pathname.endsWith(`/orders/${secondDraft.id}/items`)) {
      const body = request.postDataJSON() as {
        items: { productId: string; quantity: number }[];
      };
      api.replacements.push(body);
      api.saved = replaceItems(api.saved, body.items);

      return answer(api.saved);
    }

    if (pathname.endsWith(`/orders/${secondDraft.id}`)) {
      return answer(api.saved);
    }

    return answer({ status: 404 }, 404);
  });

  return api;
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

function entry(page: Page, description: string, action: RegExp) {
  return page
    .getByRole("listitem")
    .or(page.getByRole("row"))
    .or(page.getByRole("group"))
    .or(page.getByRole("article"))
    .filter({ hasText: description })
    .filter({ has: page.getByRole("button", { name: action }) })
    .last();
}

test.use({ viewport: { width: 390, height: 800 } });

test("edits a resumed draft at 390 px and keeps it after a reload", async ({
  page,
}) => {
  const api = await mockApi(page);
  await page.goto(`/pedidos/novo?clienteId=${customerId}`);

  const draft = page
    .getByRole("row")
    .filter({ hasText: /R\$\s*63,00/ })
    .getByRole("link", { name: /Pedido/ });
  await expect(draft).toBeVisible();
  await expectUsableAtViewport(page);
  await draft.click();

  await expect(page).toHaveURL(`/pedidos/${secondDraft.id}/editar`);
  const line = entry(page, "Sample Detergent", /remover|excluir/i);
  const quantity = line.getByRole("spinbutton").or(line.getByRole("textbox"));
  await expect(quantity).toHaveValue("7");
  await expect(page.getByText(/R\$\s*12,00/).first()).toBeVisible();

  const searchName = /produto|buscar|pesquisar/i;
  const search = page
    .getByRole("searchbox")
    .or(page.getByRole("combobox", { name: searchName }))
    .or(page.getByRole("textbox", { name: searchName }));
  await search.fill(sponge.erpId);
  await search.press("Enter");
  await expect(entry(page, sponge.description, /adicionar/i)).toBeVisible();
  await expectUsableAtViewport(page);

  const savedResponse = page.waitForResponse(
    (response) =>
      response.request().method() === "PUT" &&
      new URL(response.url()).pathname ===
        `/api/v1/orders/${secondDraft.id}/items`,
  );
  await quantity.fill("8");
  await quantity.press("Tab");
  expect((await savedResponse).ok()).toBe(true);

  await expect(page.getByText(/\bsalv[oa]s?\b/i).first()).toBeVisible();
  await expect(page.getByText(/R\$\s*72,00/).first()).toBeVisible();
  expect(api.replacements.at(-1)).toEqual({
    items: [{ productId: secondDraft.items[0]?.productId, quantity: 8 }],
  });
  await expectUsableAtViewport(page);

  await page.reload();

  await expect(quantity).toHaveValue("8");
  await expect(page.getByText(/R\$\s*72,00/).first()).toBeVisible();
  expect(api.orderMethods).not.toContain("POST");
});

const manager = {
  ...seller,
  id: "60000000-0000-4000-8000-000000000001",
  role: "MANAGER",
  erpSellerName: null,
};

// Registered after mockApi, so it answers first and falls back for the rest.
async function mockManagerApi(page: Page) {
  const api = {
    creations: [] as unknown[],
    saved: null as typeof firstDraft | null,
  };

  await page.route("**/api/v1/**", async (route) => {
    const request = route.request();
    const { pathname } = new URL(request.url());
    const method = request.method();
    const headers = {
      "access-control-allow-origin": new URL(page.url()).origin,
      "access-control-allow-credentials": "true",
    };
    const answer = (json: unknown, status = 200) =>
      route.fulfill({ json, status, headers });
    const answerDraft = () => answer({ ...api.saved, sellerId: null });

    if (method === "OPTIONS") {
      return route.fallback();
    }

    if (pathname.endsWith("/auth/me")) {
      return answer(manager);
    }

    if (pathname.endsWith("/orders") && method === "POST") {
      const body = request.postDataJSON() as { draftId: string };
      api.creations.push(body);
      api.saved = withCredit({
        ...firstDraft,
        id: body.draftId,
        totalCents: 0,
        items: [],
      });

      return answer({ id: body.draftId }, 201);
    }

    if (api.saved && pathname.endsWith(`/orders/${api.saved.id}/items`)) {
      const body = request.postDataJSON() as {
        items: { productId: string; quantity: number }[];
      };
      api.saved = replaceItems(api.saved, body.items);

      return answerDraft();
    }

    if (api.saved && pathname.endsWith(`/orders/${api.saved.id}`)) {
      return answerDraft();
    }

    return route.fallback();
  });

  return api;
}

test("lets a manager create, edit and reopen an unassigned draft at 390 px", async ({
  page,
}) => {
  await mockApi(page);
  const api = await mockManagerApi(page);
  await page.goto(`/pedidos/novo?clienteId=${customerId}`);

  const create = page.getByRole("button", { name: /novo pedido/i });
  await expect(create).toBeVisible();
  await expectUsableAtViewport(page);
  await create.click();

  await expect(page).toHaveURL(/\/pedidos\/[^/]+\/editar$/);
  expect(api.creations).toEqual([{ draftId: api.saved?.id, customerId }]);

  const search = page.getByRole("searchbox");
  await search.fill(sponge.erpId);
  await search.press("Enter");
  await entry(page, sponge.description, /adicionar/i)
    .getByRole("button", { name: /adicionar/i })
    .click();

  await expect(page.getByText(/\bsalv[oa]s?\b/i).first()).toBeVisible();
  await expect(page.getByText(/R\$\s*4,50/).first()).toBeVisible();
  await expectUsableAtViewport(page);

  await page.reload();

  const line = entry(page, sponge.description, /remover|excluir/i);
  await expect(
    line.getByRole("spinbutton").or(line.getByRole("textbox")),
  ).toHaveValue("1");
  await expect(page.getByText(/R\$\s*4,50/).first()).toBeVisible();
  await expectUsableAtViewport(page);
});

test("flags an inactive product at 390 px and saves once it is removed", async ({
  page,
}) => {
  const api = await mockApi(page);
  api.saved = {
    ...secondDraft,
    items: secondDraft.items.map((item) => ({
      ...item,
      product: { ...item.product, active: false },
    })),
  };
  await page.goto(`/pedidos/${secondDraft.id}/editar`);

  const line = entry(page, "Sample Detergent", /remover|excluir/i);
  await expect(line).toContainText(/inativ/i);
  await expectUsableAtViewport(page);

  const savedResponse = page.waitForResponse(
    (response) =>
      response.request().method() === "PUT" &&
      new URL(response.url()).pathname ===
        `/api/v1/orders/${secondDraft.id}/items`,
  );
  await line.getByRole("button", { name: /remover|excluir/i }).click();
  expect((await savedResponse).ok()).toBe(true);

  expect(api.replacements.at(-1)).toEqual({ items: [] });
  await expect(page.getByText(/\bsalv[oa]s?\b/i).first()).toBeVisible();
  await expectUsableAtViewport(page);
});
