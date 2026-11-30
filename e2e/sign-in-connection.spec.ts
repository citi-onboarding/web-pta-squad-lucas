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

declare global {
  interface Window {
    // Times from `performance.now()`, in the page.
    connectionProbe: { acceptedAt?: number; revealedAt?: number };
  }
}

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

// Records when the accepted answer reaches the page and when the router leaves
// the sign-in screen for the destination.
async function installProbe(page: Page) {
  await page.addInitScript(() => {
    window.connectionProbe = {};

    const send = window.fetch.bind(window);

    window.fetch = async (...request) => {
      const response = await send(...request);

      if (response.url.endsWith("/auth/login") && response.ok) {
        window.connectionProbe.acceptedAt = performance.now();
      }

      return response;
    };

    for (const method of ["pushState", "replaceState"] as const) {
      const change = history[method].bind(history);

      history[method] = (...state) => {
        change(...state);
        if (location.pathname === "/painel") {
          window.connectionProbe.revealedAt ??= performance.now();
        }
      };
    }
  });
}

async function openSignIn(page: Page) {
  await page.goto("/entrar");
  await expect(page.getByLabel(illustrationName)).toHaveAttribute(
    "data-scene",
    "ready",
    { timeout: 30_000 },
  );
  await page
    .getByRole("textbox", { name: "E-mail corporativo" })
    .fill(user.email);
  await page.getByLabel("Senha", { exact: true }).fill("test-password");
}

// From here on, no animation frame runs, so the scene draws nothing more.
const stopAnimationFrames = (page: Page) =>
  page.evaluate(() => {
    window.requestAnimationFrame = () => 0;
  });

// Milliseconds from the accepted answer to the destination.
async function expectDestination(page: Page) {
  await expect(page).toHaveURL(/\/painel$/);
  await expect(
    page.getByRole("heading", { name: "Painel do comercial" }),
  ).toBeVisible();

  const { acceptedAt, revealedAt } = await page.evaluate(
    () => window.connectionProbe,
  );

  return revealedAt! - acceptedAt!;
}

test.describe("connection sequence", () => {
  // Software WebGL compiles shaders slowly on the first scene.
  test.describe.configure({ timeout: 60_000 });

  test.beforeEach(async ({ page }) => {
    // A small page keeps the cost of each software-rendered frame low.
    await page.setViewportSize({ width: 960, height: 600 });
    await installProbe(page);
    await mockApi(page);
  });

  test("shows the destination no earlier than 420 ms after acceptance", async ({
    page,
  }) => {
    await openSignIn(page);
    await page.getByRole("button", { name: "Entrar" }).click();

    expect(await expectDestination(page)).toBeGreaterThanOrEqual(420);
  });

  test("reaches the destination when the scene stops drawing", async ({
    page,
  }) => {
    await openSignIn(page);
    await stopAnimationFrames(page);
    await page.getByRole("button", { name: "Entrar" }).press("Enter");

    expect(await expectDestination(page)).toBeGreaterThanOrEqual(420);
  });

  // Regression coverage: today every destination is immediate.
  test("skips the sequence with reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openSignIn(page);
    // Software rendering alone can delay the destination by hundreds of
    // milliseconds, so no frame is drawn while this is measured.
    await stopAnimationFrames(page);
    await page.getByRole("button", { name: "Entrar" }).press("Enter");

    expect(await expectDestination(page)).toBeLessThan(420);
  });
});
