import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

const illustrationName = "Ilustração: plugue DistriLux diante de uma tomada";

const user = {
  id: "3f0c8a52-6d1e-4b7a-9c43-2a5e8f1b7d90",
  name: "Test User",
  email: "user@example.com",
  role: "MANAGER",
  erpSellerName: null,
};

// Simulated API: these tests prove nothing about cookies, CORS or the backend.
async function mockApi(page: Page) {
  let isSignedIn = false;

  await page.route("**/api/v1/**", async (route) => {
    const url = route.request().url();
    const headers = {
      "access-control-allow-origin": new URL(page.url()).origin,
      "access-control-allow-credentials": "true",
      "access-control-allow-headers": "content-type",
    };

    if (url.endsWith("/auth/login")) {
      isSignedIn = true;
      await route.fulfill({ headers, json: { user } });
    } else if (url.endsWith("/sync/status")) {
      await route.fulfill({
        headers,
        json: {
          lastSuccessfulSyncAt: "2026-11-27T17:05:00.000Z",
          running: false,
          erpAvailable: true,
        },
      });
    } else if (isSignedIn) {
      await route.fulfill({ headers, json: user });
    } else {
      await route.fulfill({
        status: 401,
        headers,
        json: { title: "Unauthorized", status: 401 },
      });
    }
  });
}

// A browser that offers no 3D rendering at all.
async function disableWebGL(page: Page) {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;

    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      type: string,
      options?: unknown,
    ) {
      return type.includes("webgl")
        ? null
        : getContext.call(this, type, options);
    } as typeof getContext;
    Object.defineProperty(window, "WebGL2RenderingContext", {
      value: undefined,
    });
  });
}

test.describe("without WebGL2", () => {
  test.beforeEach(async ({ page }) => {
    await disableWebGL(page);
    await mockApi(page);
  });

  test("signs in and reaches the role destination", async ({ page }) => {
    await page.goto("/entrar");
    await page
      .getByRole("textbox", { name: "E-mail corporativo" })
      .fill(user.email);
    await page.getByLabel("Senha", { exact: true }).fill("test-password");
    await page.getByRole("button", { name: "Entrar" }).click();

    await expect(page).toHaveURL(/\/painel$/);
    await expect(
      page.getByRole("heading", { name: "Painel do comercial" }),
    ).toBeVisible();
  });

  test("shows the labelled static illustration and is accessible", async ({
    page,
  }) => {
    const pageErrors: Error[] = [];
    page.on("pageerror", (error) => pageErrors.push(error));

    await page.goto("/entrar");

    const illustration = page.getByLabel(illustrationName);

    await expect(illustration).toBeVisible();
    await expect(illustration).toHaveAttribute("data-scene", "fallback");
    await expect(illustration.getByTestId("static-scene")).toBeVisible();

    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();

    expect(violations).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
