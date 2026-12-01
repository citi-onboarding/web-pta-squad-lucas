import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

// The demonstration build, served beside the normal one. No API is simulated:
// any request to it is a failure.
test.use({ baseURL: "http://127.0.0.1:4175" });

const people = [
  { name: "Patrícia Lins", destination: "Clientes" },
  { name: "Fernanda Cavalcanti", destination: "Painel do comercial" },
  { name: "Sérgio Barros", destination: "Fila do financeiro" },
  { name: "Lucas Moura", destination: "Usuários" },
];

function recordApiRequests(page: Page) {
  const requests: string[] = [];

  page.on("request", (request) => {
    if (request.url().includes("/api/")) requests.push(request.url());
  });

  return requests;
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

for (const { name, destination } of people) {
  test(`signs in and out as ${name} at 390 px without calling the API`, async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await page.setViewportSize({ width: 390, height: 844 });

    const requests = recordApiRequests(page);

    await page.goto("/entrar");
    await page.getByRole("switch", { name: "Modo demonstração" }).click();
    await expect(page.getByRole("button", { name })).toBeVisible();
    await expectFits(page);

    await page.getByRole("button", { name }).click();
    await expect(
      page.getByRole("heading", { name: destination }),
    ).toBeVisible();
    await expect(page.getByTestId("connection-cover")).toHaveCount(0);
    await expect(page.getByText("Em construção")).toBeVisible();
    await expect(
      page.getByRole("complementary", { name: "Aviso de demonstração" }),
    ).toBeVisible();
    await expect(page.getByRole("status")).toHaveCount(0);
    await expectFits(page);

    await page.reload();
    await expect(
      page.getByRole("heading", { name: destination }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Sair" }).click();
    await expect(
      page.getByRole("switch", { name: "Modo demonstração" }),
    ).toBeVisible();
    expect(requests).toEqual([]);
  });
}
