// Change s2-02-web-customer-search: search and card in a real browser, with the
// API stubbed. Customers and amounts are invented.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";
import { waitForSettledAnimations } from "./support/settled-animations";
import {
  appearances,
  chooseAppearance,
  expectAppearance,
} from "./support/appearance";

const customerId = "00000000-0000-4000-8000-000000000001";
const name = "Construtora Maracatu Ltda";
const fieldName = "Buscar cliente por nome, código ou CNPJ";

const summary = {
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
};

const card = {
  ...summary,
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
  newOrder: { allowed: true, reason: null as string | null },
  risk: null,
};

async function mockApi(
  page: Page,
  { role = "SELLER", cardStatus = 200, customers = [summary] } = {},
) {
  await page.route("**/api/v1/**", async (route) => {
    const { pathname } = new URL(route.request().url());
    const headers = {
      "access-control-allow-origin": new URL(page.url()).origin,
      "access-control-allow-credentials": "true",
      "access-control-allow-headers": "content-type",
    };
    const answer = (json: unknown, status = 200) =>
      route.fulfill({ status, headers, json });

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

    if (pathname.endsWith("/api/v1/customers")) {
      return answer({ customers });
    }

    if (pathname.endsWith(`/customers/${customerId}`)) {
      if (cardStatus !== 200) {
        return answer({ status: cardStatus }, cardStatus);
      }

      return answer(
        role === "FINANCE"
          ? {
              ...card,
              newOrder: { allowed: false, reason: "role-cannot-order" },
            }
          : card,
      );
    }

    if (pathname.endsWith("/orders")) {
      return answer({ orders: [] });
    }

    return answer({ status: 404 }, 404);
  });
}

async function expectAccessible(page: Page) {
  await waitForSettledAnimations(page);
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();

  expect(violations).toEqual([]);
}

async function openCardFromSearch(page: Page) {
  await page.goto("/clientes");
  // The customers are listed before anything is typed.
  await expect(page.getByRole("link", { name })).toBeVisible();
  await page.getByRole("searchbox", { name: fieldName }).fill("maracatu");
  // The search is applied before its row is opened.
  await expect(page).toHaveURL("/clientes?q=maracatu");
  await page.getByRole("link", { name }).click();
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
}

// Presses Tab until the element has the focus.
async function tabTo(page: Page, target: Locator) {
  await expect(target).toBeVisible();

  for (let step = 0; step < 25; step += 1) {
    await page.keyboard.press("Tab");

    if (await target.evaluate((node) => node === document.activeElement)) {
      return;
    }
  }

  await expect(target).toBeFocused();
}

test("a seller searches, reads the card and starts an order", async ({
  page,
}) => {
  await mockApi(page);
  await openCardFromSearch(page);

  await expect(page.getByText("R$ 5.000,00")).toBeVisible();
  await expect(page.getByRole("cell", { name: "04/11/2026" })).toBeVisible();
  await page.getByRole("link", { name: "Novo pedido" }).click();

  await expect(page).toHaveURL(`/pedidos/novo?clienteId=${customerId}`);
  await expect(
    page.getByRole("heading", { name: "Rascunhos do cliente" }),
  ).toBeVisible();
});

test("a manager sees the seller and goes back to the same search", async ({
  page,
}) => {
  await mockApi(page, { role: "MANAGER" });
  await openCardFromSearch(page);
  await expect(page.getByText("Patrícia Lins")).toBeVisible();

  await page.getByRole("link", { name: "Voltar à busca" }).click();

  await expect(page).toHaveURL("/clientes?q=maracatu");
  await expect(page.getByRole("searchbox", { name: fieldName })).toHaveValue(
    "maracatu",
  );
  await expect(page.getByRole("cell", { name: "Patrícia Lins" })).toBeVisible();
});

test("finance reads the card but cannot start an order", async ({ page }) => {
  await mockApi(page, { role: "FINANCE" });
  await openCardFromSearch(page);

  const control = page.getByRole("button", { name: "Novo pedido" });
  await expect(control).toHaveAttribute("aria-disabled", "true");
  await expect(control).toHaveAccessibleDescription(
    "Pedido indisponível: o financeiro não monta pedidos.",
  );
  // Playwright treats aria-disabled as disabled, so the click is forced.
  await control.click({ force: true });
  await expect(page).toHaveURL(`/clientes/${customerId}`);
});

test("the search and the order action work by keyboard alone", async ({
  page,
}) => {
  await mockApi(page);
  await page.goto("/clientes");

  await tabTo(page, page.getByRole("searchbox", { name: fieldName }));
  await page.keyboard.type("maracatu");
  await page.keyboard.press("Enter");
  await tabTo(page, page.getByRole("link", { name }));
  await page.keyboard.press("Enter");
  await tabTo(page, page.getByRole("link", { name: "Novo pedido" }));
  await page.keyboard.press("Enter");

  await expect(page).toHaveURL(`/pedidos/novo?clienteId=${customerId}`);
});

test("a customer that is not found offers the way back", async ({ page }) => {
  await mockApi(page, { cardStatus: 404 });
  await page.goto(`/clientes/${customerId}`);

  await expect(page.getByText("Cliente não encontrado.")).toBeVisible();
  await expectAccessible(page);
  await page.getByRole("link", { name: "Voltar à busca" }).click();
  await expect(page).toHaveURL("/clientes");
});

// The workspace scrolls inside the frame; the page around it never does.
test("a long list scrolls the workspace, not the page", async ({ page }) => {
  const customers = Array.from({ length: 100 }, (_, index) => ({
    ...summary,
    id: `00000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
  }));
  await mockApi(page, { role: "MANAGER", customers });
  await page.goto("/clientes");
  await expect(page.getByRole("row")).toHaveCount(customers.length + 1);
  // An entry animation still running would hold the overflow inside its block.
  await waitForSettledAnimations(page);

  expect(
    await page.evaluate(
      () => document.documentElement.scrollHeight - window.innerHeight,
    ),
  ).toBe(0);
});

test("a code or a CNPJ is sent to the search as typed", async ({ page }) => {
  await mockApi(page, { role: "MANAGER" });
  await page.goto("/clientes");
  const field = page.getByRole("searchbox", { name: fieldName });

  for (const text of ["C0001", "61.636.375/0001-37", "61636375000137"]) {
    const request = page.waitForRequest(
      (sent) => new URL(sent.url()).searchParams.get("q") === text,
    );
    await field.fill(text);
    await request;
    await expect(page.getByRole("link", { name })).toBeVisible();
  }
});

test("a single character is searched, with no length hint", async ({
  page,
}) => {
  await mockApi(page, { role: "MANAGER" });
  await page.goto("/clientes");
  const field = page.getByRole("searchbox", { name: fieldName });

  for (const text of ["m", "5"]) {
    const request = page.waitForRequest(
      (sent) => new URL(sent.url()).searchParams.get("q") === text,
    );
    await field.fill(text);
    await request;
    await expect(page.getByRole("link", { name })).toBeVisible();
    await expect(page.getByText("Digite pelo menos")).toHaveCount(0);
  }
});

for (const appearance of appearances)
  for (const width of [1280, 390]) {
    test.describe(`at ${width} px, ${appearance}`, () => {
      test.use({ viewport: { width, height: 844 } });

      test("the search and the card fit and have no axe violation", async ({
        page,
      }) => {
        await chooseAppearance(page, appearance);
        await mockApi(page, { role: "MANAGER" });
        const expectNoSideScroll = async () =>
          expect(
            await page.evaluate(
              () =>
                document.documentElement.scrollWidth -
                document.documentElement.clientWidth,
            ),
          ).toBe(0);

        await page.goto("/clientes?q=maracatu");
        await expect(page.getByRole("link", { name })).toBeVisible();
        await expectAppearance(page, appearance);
        await expectNoSideScroll();
        await expectAccessible(page);

        await page.getByRole("link", { name }).click();
        await expect(
          page.getByRole("heading", { level: 1, name }),
        ).toBeVisible();
        await expect(page.getByRole("table")).toBeVisible();
        await expectNoSideScroll();
        await expectAccessible(page);
      });
    });
  }

// Change s3-12-web-csv-export: the export link follows the search on screen.
// The file itself is not downloaded; the address of the link is checked.
test.describe("customer list Excel export link", () => {
  const exportLink = (page: Page) =>
    page.getByRole("link", { name: "Exportar Excel" });

  test("follows the search, takes the keyboard focus and has no axe violation", async ({
    page,
  }) => {
    await mockApi(page, { role: "MANAGER" });
    await page.goto("/clientes");
    const link = exportLink(page);

    await expect(link).toHaveAttribute("href", /\/api\/v1\/customers\/export$/);
    await expect(link).toHaveAttribute("download", "");

    await page.getByRole("searchbox", { name: fieldName }).fill("maracatu");
    await expect(page).toHaveURL("/clientes?q=maracatu");
    await expect(link).toHaveAttribute(
      "href",
      /\/api\/v1\/customers\/export\?q=maracatu$/,
    );

    // The header comes right before the search field in the keyboard order.
    await page.getByRole("searchbox", { name: fieldName }).focus();
    await page.keyboard.press("Shift+Tab");
    await expect(link).toBeFocused();
    await expect(link).toHaveCSS("outline-style", "solid");
    await expect(link).toHaveCSS("outline-width", "2px");
    await expectAccessible(page);
  });

  test("is not offered when no customer was found", async ({ page }) => {
    await mockApi(page, { customers: [] });
    await page.goto("/clientes?q=nobody");

    await expect(
      page.getByText("Nenhum cliente encontrado.").first(),
    ).toBeVisible();
    await expect(exportLink(page)).toHaveCount(0);
  });
});

// The link on the navy header: where it sits and how it reads there.
for (const appearance of appearances) {
  test(`customers export link sits in the header and reads on it, ${appearance}`, async ({
    page,
  }) => {
    await chooseAppearance(page, appearance);
    await mockApi(page, { role: "MANAGER" });
    await page.goto("/clientes");
    const link = page.getByRole("link", { name: "Exportar Excel" });
    const count = page
      .getByText("1 cliente encontrado", { exact: true })
      .first();
    const band = page.locator(".bg-surface-institutional").filter({
      has: page.getByRole("heading", { name: "Consulta de clientes" }),
    });
    await expect(link).toBeVisible();
    await expectAppearance(page, appearance);

    const [bandBox, countBox, linkBox] = await Promise.all(
      [band, count, link].map(async (item) => (await item.boundingBox())!),
    );
    // Inside the header, so no row of its own is left above the content.
    expect(linkBox!.y).toBeGreaterThanOrEqual(bandBox!.y);
    expect(linkBox!.y + linkBox!.height).toBeLessThanOrEqual(
      bandBox!.y + bandBox!.height,
    );
    // After the count, on the same line, 16px apart.
    expect(Math.round(linkBox!.x - (countBox!.x + countBox!.width))).toBe(16);
    expect(linkBox!.height).toBe(32);
    await expect(link).toHaveCSS("color", "rgb(255, 255, 255)");
    await expect(link).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await expect(link).toHaveCSS("border-top-width", "1px");
    await expect(link).toHaveCSS("border-top-left-radius", "8px");
    await expect(link).toHaveCSS("padding-left", "12px");
    await expect(link).toHaveCSS("font-size", "13px");
    await expect(link).toHaveCSS("font-weight", "500");

    await link.focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await expect(link).toHaveCSS("outline-color", "rgb(255, 255, 255)");
    await expect(link).toHaveCSS("outline-width", "2px");
    await expect(link).toHaveCSS("outline-offset", "2px");

    await waitForSettledAnimations(page);
    const contrast = await new AxeBuilder({ page })
      .include("a[download]")
      .withRules(["color-contrast"])
      .analyze();
    expect(contrast.violations).toEqual([]);
    expect(contrast.incomplete).toEqual([]);
    const ratio = contrast.passes[0]!.nodes[0]!.any[0]!.data as {
      contrastRatio: number;
    };
    expect(ratio.contrastRatio).toBeGreaterThanOrEqual(4.5);
  });
}

test("customers export link goes below the count on a narrow screen", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await mockApi(page, { role: "MANAGER" });
  await page.goto("/clientes");
  const link = page.getByRole("link", { name: "Exportar Excel" });
  const count = page.getByText("1 cliente encontrado", { exact: true }).first();
  await expect(link).toBeVisible();

  const countBox = (await count.boundingBox())!;
  const linkBox = (await link.boundingBox())!;
  expect(linkBox.y).toBeGreaterThanOrEqual(countBox.y + countBox.height);
  expect(linkBox.x + linkBox.width).toBeLessThanOrEqual(360);
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    ),
  ).toBe(0);
});
