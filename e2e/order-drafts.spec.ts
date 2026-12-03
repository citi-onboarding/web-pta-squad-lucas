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
} from "../src/features/orders/__tests__/fixtures";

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

  const name = /R\$\s*63,00/;
  const draft = page
    .getByRole("link", { name })
    .or(page.getByRole("button", { name }));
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
