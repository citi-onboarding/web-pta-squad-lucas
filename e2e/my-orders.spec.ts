import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

import {
  draftOrder,
  manyOrders,
  sentDetail,
  sentOrder,
} from "../src/features/orders/__tests__/tracked-order-fixtures";
import type {
  TrackedDetail,
  TrackedSummary,
} from "../src/features/orders/__tests__/tracked-order-fixtures";

type MockResponse = { status?: number; json: unknown };

const user = {
  id: "3f0c8a52-6d1e-4b7a-9c43-2a5e8f1b7d90",
  name: "Test User",
  email: "user@example.com",
  erpSellerName: "TEST SELLER",
};

const PAGE_SIZE = 20;
const CURSOR_PREFIX = "after-";

// A sent order with five items whose descriptions are long, as some are.
const fiveItemOrder: TrackedDetail = {
  ...sentDetail,
  items: Array.from({ length: 5 }, (_, index) => ({
    ...sentDetail.items[index % 2]!,
    id: `72000000-0000-4000-8000-00000000001${index}`,
    product: {
      erpId: `P01${index}0`,
      description: `Detergente líquido concentrado multiuso embalagem econômica ${index + 1}`,
      unit: "CX",
      active: true,
    },
    quantity: 1200 + index,
    unitPriceCents: 123456,
    subtotalCents: 148147200 + index,
  })),
};

// The detail the server would return for an order of the list.
function detailOf(order: TrackedSummary): TrackedDetail {
  return {
    ...order,
    updatedAt: order.createdAt,
    reviewedTotalCents: order.totalCents,
    erpTotalCents: null,
    items: [],
    history: [],
  };
}

type ApiOptions = {
  role?: string;
  orders?: TrackedSummary[];
  details?: TrackedDetail[];
  listResponse?: () => MockResponse;
};

// Plays the server's part: filters, pages of 20 and one 404 for any order the
// user cannot see. Every order request is recorded.
async function mockApi(page: Page, options: ApiOptions = {}) {
  const { role = "SELLER", orders = [], details = [] } = options;
  const orderRequests: string[] = [];

  await page.route("**/api/v1/**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const headers = {
      "access-control-allow-origin": new URL(page.url()).origin,
      "access-control-allow-credentials": "true",
      "access-control-allow-headers": "content-type",
      "access-control-allow-methods": "GET",
    };
    const answer = ({ status = 200, json }: MockResponse) =>
      route.fulfill({ status, json, headers });

    if (request.method() === "OPTIONS") {
      return route.fulfill({ status: 204, headers });
    }

    if (url.pathname.endsWith("/auth/me")) {
      return answer({ json: { ...user, role } });
    }

    if (url.pathname.endsWith("/sync/status")) {
      return answer({
        json: {
          lastSuccessfulSyncAt: "2026-12-05T12:00:00.000Z",
          running: false,
          erpAvailable: true,
        },
      });
    }

    if (url.pathname.endsWith("/orders/mine")) {
      orderRequests.push(url.toString());

      if (options.listResponse) {
        return answer(options.listResponse());
      }

      const customerId = url.searchParams.get("customerId");
      const status = url.searchParams.get("status");
      const cursor = url.searchParams.get("cursor");
      const matching = orders.filter(
        (order) =>
          (!customerId || order.customer.id === customerId) &&
          (!status || order.status === status),
      );
      const start = cursor ? Number(cursor.slice(CURSOR_PREFIX.length)) : 0;
      const end = start + PAGE_SIZE;

      return answer({
        json: {
          orders: matching.slice(start, end),
          nextCursor: end < matching.length ? `${CURSOR_PREFIX}${end}` : null,
        },
      });
    }

    const detailMatch = /\/orders\/mine\/([^/]+)$/.exec(url.pathname);

    if (detailMatch) {
      orderRequests.push(url.toString());
      const id = decodeURIComponent(detailMatch[1]!);
      const detail =
        details.find((entry) => entry.id === id) ??
        orders.filter((order) => order.id === id).map(detailOf)[0];

      return detail
        ? answer({ json: detail })
        : answer({
            status: 404,
            json: { type: "about:blank", title: "Not Found", status: 404 },
          });
    }

    return answer({ status: 404, json: { status: 404 } });
  });

  return orderRequests;
}

async function expectAccessible(page: Page) {
  const accessibility = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();

  expect(accessibility.violations).toEqual([]);
}

async function pageScrollsSideways(page: Page) {
  return page.evaluate(
    () =>
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth,
  );
}

// What keyboard focus lands on inside the page content, Tab after Tab from
// the top of the page.
async function focusOrderInMain(page: Page) {
  const reached: string[] = [];
  let leftMain = false;

  for (let press = 0; press < 80 && !leftMain; press += 1) {
    await page.keyboard.press("Tab");
    const focused = await page.evaluate(() => {
      const element = document.activeElement;

      if (!element?.closest("main")) {
        return null;
      }

      if (element instanceof HTMLSelectElement) {
        return element.labels?.[0]?.textContent ?? "select";
      }

      return (
        element.getAttribute("href") ??
        element.getAttribute("aria-label") ??
        element.textContent ??
        ""
      );
    });

    if (focused === null) {
      leftMain = reached.length > 0;
    } else {
      reached.push(focused);
    }
  }

  return reached;
}

const listHeading = (page: Page) =>
  page.getByRole("heading", { name: "Meus pedidos" });

test.describe("my orders by keyboard", () => {
  test("reaches the filters, the table, each order and Carregar mais in reading order", async ({
    page,
  }) => {
    const orders = manyOrders(25);
    await mockApi(page, { orders });
    await page.goto("/pedidos?status=DRAFT");
    await expect(
      page.getByRole("button", { name: "Carregar mais" }),
    ).toBeVisible();

    expect(await focusOrderInMain(page)).toEqual([
      "Cliente",
      "Status",
      "Limpar filtros",
      "Tabela de pedidos",
      ...orders.slice(0, PAGE_SIZE).map((order) => `/pedidos/${order.id}`),
      "Carregar mais",
    ]);
  });

  test("opens an order with Enter", async ({ page }) => {
    await mockApi(page, { orders: [sentOrder], details: [sentDetail] });
    await page.goto("/pedidos");
    const link = page.getByRole("link", { name: "Pedido 70000000" });

    await link.focus();
    await page.keyboard.press("Enter");

    await expect(page).toHaveURL(new RegExp(`/pedidos/${sentOrder.id}$`));
    await expect(
      page.getByRole("heading", { name: "Pedido 70000000" }),
    ).toBeVisible();
  });
});

test("keeps the filters after the back button and a reload", async ({
  page,
}) => {
  await mockApi(page, {
    orders: [draftOrder, sentOrder],
    details: [sentDetail],
  });
  await page.goto("/pedidos");
  await expect(page.getByRole("row", { name: /Mercado Sol/ })).toBeVisible();
  const status = page.getByRole("combobox", { name: "Status" });
  const customer = page.getByRole("combobox", { name: "Cliente" });
  await status.selectOption({ label: "Enviado ao ERP" });
  await customer.selectOption({ label: "Atacado Bom Preço" });
  await expect(page.getByRole("row", { name: /Mercado Sol/ })).toHaveCount(0);
  const expectFiltered = async () => {
    await expect(page).toHaveURL(
      `/pedidos?customerId=${sentOrder.customer.id}&status=SENT_TO_ERP`,
    );
    await expect(status).toHaveValue("SENT_TO_ERP");
    await expect(customer).toHaveValue(sentOrder.customer.id);
    await expect(
      page.getByRole("row", { name: /Atacado Bom Preço/ }),
    ).toBeVisible();
    await expect(page.getByRole("row", { name: /Mercado Sol/ })).toHaveCount(0);
  };

  await page
    .getByRole("row", { name: /Atacado Bom Preço/ })
    .getByRole("link")
    .click();
  await expect(
    page.getByRole("heading", { name: "Pedido 70000000" }),
  ).toBeVisible();
  await page.goBack();

  await expectFiltered();

  await page.reload();

  await expectFiltered();
});

test.describe("my orders at 375 px", () => {
  test.use({ viewport: { width: 375, height: 800 } });

  test("scrolls only the orders table, inside its focusable region", async ({
    page,
  }) => {
    const longName = {
      ...sentOrder,
      customer: {
        ...sentOrder.customer,
        name: "Distribuidora Comercial de Alimentos e Bebidas do Nordeste Ltda ME",
      },
    };
    await mockApi(page, { orders: [longName, ...manyOrders(25)] });
    await page.goto("/pedidos");
    await expect(
      page.getByRole("button", { name: "Carregar mais" }),
    ).toBeVisible();

    expect(await pageScrollsSideways(page)).toBe(false);
    const region = page.getByRole("region", { name: "Tabela de pedidos" });
    await expect(region).toBeVisible();
    await expect(region).toHaveAttribute("tabindex", "0");
    await expect(region.getByRole("table")).toHaveCount(1);
    const box = await region.evaluate((element) => ({
      overflowX: getComputedStyle(element).overflowX,
      scrolls: element.scrollWidth > element.clientWidth,
    }));
    expect(["auto", "scroll"]).toContain(box.overflowX);
    expect(box.scrolls).toBe(true);
  });

  test("scrolls only the items, inside their focusable region", async ({
    page,
  }) => {
    await mockApi(page, { details: [fiveItemOrder] });
    await page.goto(`/pedidos/${fiveItemOrder.id}`);
    await expect(page.getByRole("table")).toBeVisible();

    expect(await pageScrollsSideways(page)).toBe(false);
    const region = page.getByRole("region", { name: "Itens do pedido" });
    await expect(region).toBeVisible();
    await expect(region.getByRole("table")).toHaveCount(1);
    const box = await region.evaluate((element) => ({
      overflowX: getComputedStyle(element).overflowX,
      scrolls: element.scrollWidth > element.clientWidth,
    }));
    expect(["auto", "scroll"]).toContain(box.overflowX);
    expect(box.scrolls).toBe(true);
  });

  test("shows where the keyboard is in the items region", async ({ page }) => {
    await mockApi(page, { details: [fiveItemOrder] });
    await page.goto(`/pedidos/${fiveItemOrder.id}`);
    await expect(page.getByRole("table")).toBeVisible();
    const region = page.getByRole("region", { name: "Itens do pedido" });

    await page.getByRole("link", { name: "Voltar aos pedidos" }).focus();
    await page.keyboard.press("Tab");

    await expect(region).toBeFocused();
    // A style of the page's own, not the browser's thin default ring.
    const focus = await region.evaluate((element) => {
      const style = getComputedStyle(element);

      return {
        outline:
          style.outlineStyle !== "none" && parseFloat(style.outlineWidth) >= 2,
        shadow: style.boxShadow !== "none",
      };
    });
    expect(focus.outline || focus.shadow).toBe(true);
  });
});

for (const dark of [false, true]) {
  test.describe(`my orders accessibility check, ${dark ? "dark" : "light"} appearance`, () => {
    // Turns the dark appearance on once the page shows what is checked.
    const appearance = async (page: Page) => {
      if (dark) {
        await page.getByRole("switch", { name: "Modo escuro" }).click();
        await expect(
          page.getByRole("switch", { name: "Modo escuro" }),
        ).toBeChecked();
      }
    };

    test.beforeEach(async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
    });

    test("the list", async ({ page }) => {
      await mockApi(page, {
        orders: [draftOrder, sentOrder, ...manyOrders(25)],
      });
      await page.goto("/pedidos");
      await expect(
        page.getByRole("button", { name: "Carregar mais" }),
      ).toBeVisible();
      await appearance(page);

      await expectAccessible(page);
    });

    test("the list failure", async ({ page }) => {
      await mockApi(page, {
        listResponse: () => ({
          status: 500,
          json: { type: "about:blank", title: "Error", status: 500 },
        }),
      });
      await page.goto("/pedidos");
      await expect(
        page.getByRole("alert").filter({
          hasText: "Não foi possível carregar os pedidos.",
        }),
      ).toBeVisible();
      await appearance(page);

      await expectAccessible(page);
    });

    test("the detail", async ({ page }) => {
      await mockApi(page, { details: [fiveItemOrder] });
      await page.goto(`/pedidos/${fiveItemOrder.id}`);
      await expect(page.getByRole("table")).toBeVisible();
      await appearance(page);

      await expectAccessible(page);
    });

    test("the unavailable screen", async ({ page }) => {
      await mockApi(page);
      await page.goto(`/pedidos/${sentOrder.id}`);
      await expect(
        page.getByText(
          "Este pedido está indisponível ou você não tem acesso a ele.",
        ),
      ).toBeVisible();
      await appearance(page);

      await expectAccessible(page);
    });
  });
}

test.describe("my orders by role", () => {
  test("keeps the finance page at /pedidos without an order request", async ({
    page,
  }) => {
    const orderRequests = await mockApi(page, {
      role: "FINANCE",
      orders: [draftOrder],
    });
    await page.goto("/pedidos");

    await expect(page.getByRole("heading", { name: "Pedidos" })).toBeVisible();
    await expect(page.getByText("Em construção")).toBeVisible();
    await expect(listHeading(page)).toHaveCount(0);
    expect(orderRequests).toEqual([]);
  });

  for (const role of ["FINANCE", "ADMIN"]) {
    test(`refuses an order detail to ${role} without a request`, async ({
      page,
    }) => {
      const orderRequests = await mockApi(page, {
        role,
        details: [sentDetail],
      });
      await page.goto(`/pedidos/${sentDetail.id}`);

      await expect(
        page.getByText("Você não tem acesso a esta página"),
      ).toBeVisible();
      await expect(page.getByText("Atacado Bom Preço")).toHaveCount(0);
      expect(orderRequests).toEqual([]);
    });
  }
});
