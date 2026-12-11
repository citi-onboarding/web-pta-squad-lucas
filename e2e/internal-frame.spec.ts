import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

import {
  sentDetail,
  sentOrder,
} from "../src/features/orders/__tests__/tracked-order-fixtures";
import { contracts } from "../src/features/contracts/__tests__/fixtures";
import { weeklyRevenue } from "../src/features/dashboard/__tests__/fixtures";
import { makeReport } from "../src/features/historical-load/__tests__/fixtures";

test.describe.configure({ mode: "parallel" });

// Simulated API: these tests prove nothing about cookies, CORS or the backend.
async function mockApi(page: Page, role: string) {
  const identity = {
    status: 200,
    delay: undefined as Promise<void> | undefined,
  };
  const signOut = { status: 204 };
  let signedIn = true;
  const signIn = {
    requireCredentials() {
      signedIn = false;
    },
  };
  await page.route("**/api/v1/**", async (route) => {
    const { pathname } = new URL(route.request().url());
    const headers = {
      "access-control-allow-origin": new URL(page.url()).origin,
      "access-control-allow-credentials": "true",
      "access-control-allow-headers": "content-type",
    };

    if (pathname.endsWith("/sync/status")) {
      await route.fulfill({
        headers,
        json: {
          lastSuccessfulSyncAt: "2026-11-27T17:05:00.000Z",
          running: false,
          erpAvailable: true,
        },
      });
    } else if (
      pathname.endsWith("/auth/me") ||
      pathname.endsWith("/auth/login")
    ) {
      const user = {
        id: "3f0c8a52-6d1e-4b7a-9c43-2a5e8f1b7d90",
        name: "Maria Fernanda de Albuquerque Cavalcanti",
        email: "user@example.com",
        role,
        erpSellerName: role === "SELLER" ? "TEST SELLER" : null,
      };

      if (pathname.endsWith("/auth/login")) {
        signedIn = true;
        return route.fulfill({ headers, json: { user } });
      }

      await identity.delay;
      const status = signedIn ? identity.status : 401;
      await route.fulfill({
        status,
        headers,
        json: status === 200 ? user : { status },
      });
    } else if (pathname.endsWith("/auth/logout")) {
      const { status } = signOut;
      if (status === 204) signedIn = false;
      await route.fulfill({ status, headers });
    } else if (pathname.endsWith("/contracts")) {
      await route.fulfill({ headers, json: contracts });
    } else if (pathname.endsWith("/customers")) {
      await route.fulfill({
        headers,
        json: {
          customers: [
            {
              id: "00000000-0000-4000-8000-000000000001",
              erpId: "C0001",
              name: "Construtora Maracatu Ltda",
              cnpj: "61636375000137",
              city: "Recife",
              state: "PE",
              segment: "Construção",
              status: "ACTIVE",
              seller: null,
            },
          ],
        },
      });
    } else if (pathname.endsWith("/dashboard/weekly-revenue")) {
      await route.fulfill({ headers, json: weeklyRevenue });
    } else if (pathname.endsWith("/orders/mine")) {
      await route.fulfill({
        headers,
        json: { orders: [sentOrder], nextCursor: null },
      });
    } else if (pathname.endsWith(`/orders/mine/${sentOrder.id}`)) {
      await route.fulfill({ headers, json: sentDetail });
    } else if (pathname.endsWith("/historical-load/report")) {
      // Design D8 of change s3-10-web-history-load-report: /carga is a page
      // with a report now, not a placeholder.
      await route.fulfill({ headers, json: makeReport() });
    } else {
      await route.fulfill({ headers, json: [] });
    }
  });
  return { identity, signOut, signIn };
}

async function expectFits(page: Page) {
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    ),
  ).toBeLessThanOrEqual(0);

  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();

  expect(violations).toEqual([]);
}

const pages = [
  { role: "SELLER", path: "/clientes", heading: "Clientes" },
  { role: "MANAGER", path: "/contratos", heading: "Contratos e avisos" },
  { role: "FINANCE", path: "/financeiro/fila", heading: "Fila do financeiro" },
  { role: "ADMIN", path: "/usuarios", heading: "Usuários" },
  { role: "ADMIN", path: "/sincronizacao", heading: "Sincronização com o ERP" },
  {
    role: "SELLER",
    path: "/usuarios",
    heading: "Você não tem acesso a esta página",
  },
];

for (const width of [1440, 900, 390]) {
  for (const { role, path, heading } of pages) {
    test(`frames ${path} for ${role} at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.emulateMedia({ colorScheme: "dark" });
      await mockApi(page, role);
      await page.goto(path);

      await expect(
        page.getByRole("heading", { name: heading, exact: true }),
      ).toBeVisible();

      const menu = page.getByRole("navigation", { name: "Menu principal" });

      for (const link of await menu.getByRole("link").all()) {
        await expect(link).toBeInViewport();
      }
      await expect(menu.getByRole("button", { name: "Sair" })).toBeInViewport();
      await expect(page.getByRole("img", { name: "DistriLux" })).toBeVisible();

      const nav = (await menu.boundingBox())!;
      const title = (await page
        .getByRole("heading", { name: heading, exact: true })
        .boundingBox())!;

      // Beside the content on wide screens, above it on narrow ones.
      if (width > 860) expect(title.x).toBeGreaterThan(nav.x + nav.width);
      else expect(title.y).toBeGreaterThan(nav.y + nav.height);

      await expect(
        page.getByRole("switch", { name: "Modo escuro" }),
      ).not.toBeChecked();
      await expectFits(page);
    });
  }
}

const menu = (page: Page) =>
  page.getByRole("navigation", { name: "Menu principal" });
const theme = (page: Page) =>
  menu(page).getByRole("switch", { name: "Modo escuro" });

test("collapses the desktop menu, shows accessible tooltips and keeps the choice", async ({
  page,
}) => {
  const { signOut } = await mockApi(page, "ADMIN");
  signOut.status = 500;
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/usuarios");

  const sidebar = page.getByRole("banner");
  await expect(sidebar).toHaveCSS("width", "232px");
  await expect(
    menu(page).getByRole("link", { name: "Usuários", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  await page.getByRole("button", { name: "Recolher menu" }).click();
  await expect(sidebar).toHaveCSS("width", "64px");

  const sync = menu(page).getByRole("link", {
    name: "Sincronização com o ERP",
  });
  await sync.hover();
  const tooltip = page.getByRole("tooltip");
  await expect(tooltip).toHaveText("Sincronização com o ERP");
  await expect(tooltip).toBeInViewport();
  await page.keyboard.press("Escape");
  await expect(tooltip).toBeHidden();
  await sync.focus();
  await expect(tooltip).toHaveText("Sincronização com o ERP");
  await page.keyboard.press("Escape");
  await sync.click();
  await expect(page).toHaveURL(/\/sincronizacao$/);
  await page.reload();
  await expect(sidebar).toHaveCSS("width", "64px");

  await menu(page).getByRole("button", { name: "Sair" }).click();
  await expect(
    page.getByText("Não foi possível sair. Você continua conectado.", {
      exact: true,
    }),
  ).toBeInViewport();

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(
    page.getByRole("button", { name: "Expandir menu" }),
  ).toBeHidden();
  for (const link of await menu(page).getByRole("link").all()) {
    await expect(link).toBeInViewport();
  }
  await expectFits(page);

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.getByRole("button", { name: "Expandir menu" }).click();
  await expect(sidebar).toHaveCSS("width", "232px");
});

test("keeps the rounded workspace in place while its content scrolls", async ({
  page,
}) => {
  await mockApi(page, "ADMIN");
  await page.setViewportSize({ width: 1280, height: 420 });
  await page.goto("/usuarios");
  const workspace = page.locator(".shell-content");
  await expect(workspace).toBeVisible();
  const bounds = await workspace.boundingBox();
  expect(bounds?.y).toBeGreaterThan(0);
  expect(bounds && bounds.x + bounds.width).toBeLessThan(1280);
  expect(bounds && bounds.y + bounds.height).toBeLessThan(420);
  await expect(workspace).not.toHaveCSS("border-top-left-radius", "0px");

  const scroll = await workspace.evaluate((element) => {
    const extra = document.createElement("div");
    extra.style.flex = "0 0 1000px";
    element.append(extra);
    element.scrollTop = 300;
    return { workspace: element.scrollTop, window: window.scrollY };
  });
  expect(scroll.workspace).toBeGreaterThan(0);
  expect(scroll.window).toBe(0);
});

for (const width of [1280, 390]) {
  const darkPages = [
    ...pages,
    { role: "MANAGER", path: "/painel" },
    { role: "MANAGER", path: "/clientes-em-risco" },
    { role: "MANAGER", path: "/clientes" },
    { role: "MANAGER", path: "/triagem" },
    { role: "MANAGER", path: "/pedidos" },
    { role: "FINANCE", path: "/pedidos" },
    { role: "FINANCE", path: "/clientes" },
    { role: "FINANCE", path: "/painel" },
    { role: "SELLER", path: "/clientes-em-risco" },
    { role: "SELLER", path: "/triagem" },
    { role: "SELLER", path: "/pedidos" },
    { role: "SELLER", path: `/pedidos/${sentOrder.id}` },
    { role: "ADMIN", path: "/carga" },
  ];

  for (const { role, path } of darkPages) {
    test(`keeps ${path} accessible for ${role} in both appearances at ${width} px`, async ({
      page,
    }) => {
      await mockApi(page, role);
      await page.setViewportSize({ width, height: 844 });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(path);
      const appearance = theme(page);
      await expect(appearance).not.toBeChecked();
      if (path.startsWith("/pedidos/"))
        await expect(page.getByRole("table")).toBeVisible();
      await expectFits(page);

      const header = page.locator(".shell-header");
      const background = await header.evaluate(
        (element) => getComputedStyle(element).backgroundColor,
      );
      await appearance.click();
      await expect(appearance).toBeChecked();
      await expect(header).not.toHaveCSS("background-color", background);
      await expectFits(page);
    });
  }
}

test("keeps dark appearance on reload and on the next internal page", async ({
  page,
}) => {
  await mockApi(page, "ADMIN");
  await page.goto("/usuarios");
  await theme(page).click();
  await page.addInitScript(() => {
    const recordTheme = () => {
      const root = document.documentElement;
      if (root?.dataset.theme !== "dark") return;
      observer.disconnect();
      root.dataset.darkSetAt = String(performance.now());
    };
    const observer = new MutationObserver(recordTheme);
    observer.observe(document, {
      attributes: true,
      attributeFilter: ["data-theme"],
      childList: true,
      subtree: true,
    });
    recordTheme();
  });
  await page.reload();

  await expect
    .poll(() =>
      page.evaluate(() => {
        const setAt = document.documentElement.dataset.darkSetAt;
        const firstPaint = performance.getEntriesByName(
          "first-paint",
          "paint",
        )[0];
        return (
          setAt !== undefined &&
          firstPaint !== undefined &&
          Number(setAt) <= firstPaint.startTime
        );
      }),
    )
    .toBe(true);
  await expect(theme(page)).toBeChecked();
  await menu(page).getByRole("link", { name: "Carga do histórico" }).click();
  await expect(page).toHaveURL(/\/carga$/);
  await expect(theme(page)).toBeChecked();
});

test("keeps an identity failure light with a retry while a dark choice is stored", async ({
  page,
}) => {
  const { identity } = await mockApi(page, "ADMIN");
  await page.goto("/usuarios");
  await theme(page).click();
  identity.status = 429;
  await page.reload();

  await expect(
    page.getByRole("heading", { name: "Não foi possível conectar" }),
  ).toBeVisible();
  await expect(
    page.getByText(
      "Não conseguimos verificar sua sessão. Tente novamente em alguns instantes.",
    ),
  ).toBeVisible();
  await expect(menu(page)).toBeHidden();
  await expectFits(page);

  identity.status = 200;
  await page.getByRole("button", { name: "Tentar novamente" }).click();
  await expect(theme(page)).toBeChecked();
});

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(`sign-in entrance with motion preference ${reducedMotion}`, async ({
    page,
  }, testInfo) => {
    const { signIn } = await mockApi(page, "ADMIN");
    signIn.requireCredentials();
    await page.emulateMedia({ reducedMotion });
    await page.goto("/entrar");
    await page
      .getByRole("textbox", { name: "E-mail corporativo" })
      .fill("user@example.com");
    await page.getByLabel("Senha", { exact: true }).fill("test-password");
    await page.getByRole("button", { name: "Entrar" }).click();

    await expect(menu(page)).toBeVisible();
    const energy = page.locator(".shell-energy");
    if (reducedMotion === "no-preference") {
      await expect(energy).toBeVisible();
      const screenshot = testInfo.outputPath("energized-frame.png");
      await page.screenshot({ path: screenshot });
      await testInfo.attach("energized-frame", {
        path: screenshot,
        contentType: "image/png",
      });
    }
    await expect(energy).toBeHidden();
    await page.reload();
    await expect(menu(page)).toBeVisible();
    await expect(energy).toBeHidden();
  });
}

for (const dark of [false, true]) {
  test(`shares the pointer highlight on clickable cells in ${dark ? "dark" : "light"} mode`, async ({
    page,
  }) => {
    await mockApi(page, "MANAGER");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/clientes");
    if (dark) await theme(page).click();
    const search = page.getByRole("searchbox", {
      name: "Buscar cliente por nome, código ou CNPJ",
    });
    await search.pressSequentially("mara");
    await expect(search).toHaveValue("mara");
    const customer = page.getByRole("row", { name: /Construtora Maracatu/ });
    await customer.hover();
    const highlight = await customer.evaluate(
      (element) => getComputedStyle(element).backgroundColor,
    );
    expect(highlight).not.toBe("rgba(0, 0, 0, 0)");

    await menu(page).getByRole("link", { name: "Painel do comercial" }).click();
    const shortcut = page
      .getByRole("region", { name: "Pendências operacionais" })
      .getByText("Contratos para avisar", { exact: true })
      .locator("..");
    await shortcut.hover();
    await expect(shortcut).toHaveCSS("background-color", highlight);

    const indicator = page
      .getByText("Pedidos no financeiro", { exact: true })
      .locator("..");
    const background = await indicator.evaluate(
      (element) => getComputedStyle(element).backgroundColor,
    );
    await indicator.hover();
    await expect(indicator).toHaveCSS("background-color", background);
    await expectFits(page);
  });
}

test("keeps the browser transition pending until the next frame is ready", async ({
  page,
}) => {
  const { identity } = await mockApi(page, "ADMIN");
  await page.addInitScript(() => {
    const start = document.startViewTransition.bind(document);
    document.startViewTransition = (update) => {
      document.documentElement.dataset.oldPage =
        document.querySelector("h1")?.textContent ?? "";
      document.documentElement.dataset.transition = "pending";
      return start(async () => {
        if (typeof update === "function") await update();
        document.documentElement.dataset.transition = "ready";
      });
    };
  });
  await page.goto("/usuarios");
  await expect(
    page.getByRole("heading", { name: "Usuários", exact: true }),
  ).toBeVisible();
  const gate = Promise.withResolvers<void>();
  identity.delay = gate.promise;
  try {
    await menu(page).getByRole("link", { name: "Carga do histórico" }).click();
    await expect(page.locator("html")).toHaveAttribute(
      "data-old-page",
      "Usuários",
    );
    await expect(page.locator("html")).toHaveAttribute(
      "data-transition",
      "pending",
    );
  } finally {
    gate.resolve();
  }
  await expect(page.locator("html")).toHaveAttribute(
    "data-transition",
    "ready",
  );
  await expect(
    page.getByRole("heading", { name: "Carga do histórico" }),
  ).toBeVisible();
});

test("menu and appearance controls still work with blocked storage", async ({
  page,
}) => {
  await mockApi(page, "ADMIN");
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("Storage denied", "SecurityError");
      },
    });
  });
  await page.goto("/usuarios");
  await expect(theme(page)).not.toBeChecked();
  await page.getByRole("button", { name: "Recolher menu" }).click();
  await expect(
    page.getByRole("button", { name: "Expandir menu" }),
  ).toBeVisible();
  await theme(page).click();
  await expect(theme(page)).toBeChecked();

  await page.reload();
  await expect(
    page.getByRole("button", { name: "Recolher menu" }),
  ).toBeVisible();
  await expect(theme(page)).not.toBeChecked();
});

test("keeps sign-in and password creation light after a dark preference", async ({
  page,
}) => {
  const { signIn } = await mockApi(page, "ADMIN");
  await page.goto("/usuarios");
  await theme(page).click();
  signIn.requireCredentials();

  for (const path of ["/entrar", "/criar-senha"]) {
    await page.goto(path);
    const main = page.getByRole("main");
    await expect(main).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    const colorsWithDarkChoice = await main.evaluate((element) => {
      const styles = getComputedStyle(element);
      return [styles.backgroundColor, styles.color];
    });
    const lightColors = await main.evaluate((element) => {
      document.documentElement.dataset.theme = "light";
      const styles = getComputedStyle(element);
      return [styles.backgroundColor, styles.color];
    });
    expect(colorsWithDarkChoice).toEqual(lightColors);
  }
});
