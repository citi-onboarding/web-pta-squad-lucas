import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

const illustrationName = "Ilustração: plugue DistriLux diante de uma tomada";
const rejected =
  "E-mail ou senha incorretos. Confira os dados e tente novamente.";

const user = {
  id: "3f0c8a52-6d1e-4b7a-9c43-2a5e8f1b7d90",
  name: "Test User",
  email: "user@example.com",
  role: "MANAGER",
  erpSellerName: null,
};

// Simulated API: these tests prove nothing about cookies, CORS or the backend.
async function mockApi(page: Page, { identityDelayMs = 0 } = {}) {
  let isSignedIn = false;

  await page.route("**/api/v1/**", async (route) => {
    const url = route.request().url();
    const headers = {
      "access-control-allow-origin": new URL(page.url()).origin,
      "access-control-allow-credentials": "true",
      "access-control-allow-headers": "content-type",
    };
    const unauthorized = {
      status: 401,
      headers,
      json: { title: "Unauthorized", status: 401 },
    };

    if (url.endsWith("/auth/login")) {
      const body = route.request().postDataJSON() as { password?: string };

      if (body?.password === "wrong-password") {
        await route.fulfill(unauthorized);
      } else {
        isSignedIn = true;
        await route.fulfill({ headers, json: { user } });
      }
    } else if (url.endsWith("/auth/logout")) {
      isSignedIn = false;
      await route.fulfill({ status: 204, headers });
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
      await new Promise((resolve) => setTimeout(resolve, identityDelayMs));
      await route.fulfill({ headers, json: user });
    } else {
      await route.fulfill(unauthorized);
    }
  });
}

// Counts the draw calls and frame requests of the real scene.
async function installDrawProbe(page: Page) {
  await page.addInitScript(() => {
    const probe = { draws: 0, frames: 0 };

    Object.assign(window, { drawProbe: probe });

    const requestFrame = window.requestAnimationFrame.bind(window);

    window.requestAnimationFrame = (callback) => {
      probe.frames += 1;

      return requestFrame(callback);
    };

    const gl = WebGL2RenderingContext.prototype as unknown as Record<
      string,
      (...args: unknown[]) => unknown
    >;

    for (const name of ["drawArrays", "drawElements"]) {
      const original = gl[name]!;

      gl[name] = function (this: unknown, ...args: unknown[]) {
        probe.draws += 1;

        return original.apply(this, args);
      };
    }
  });
}

const readProbe = (page: Page) =>
  page.evaluate(() => ({
    ...(window as unknown as { drawProbe: { draws: number; frames: number } })
      .drawProbe,
  }));

const waitForScene = (page: Page) =>
  expect(page.getByLabel(illustrationName)).toHaveAttribute(
    "data-scene",
    "ready",
    { timeout: 30_000 },
  );

async function fillAndSubmit(page: Page, password = "test-password") {
  await page
    .getByRole("textbox", { name: "E-mail corporativo" })
    .fill(user.email);
  await page.getByLabel("Senha", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Entrar" }).click();
}

async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();

  expect(violations).toEqual([]);
}

const queryCover = (page: Page) => page.getByTestId("connection-cover");

const background = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.body).backgroundColor);

test.describe("destination reveal and return", () => {
  // Software WebGL compiles shaders slowly on the first scene.
  test.describe.configure({ timeout: 60_000 });

  test("covers the destination until it is confirmed, then leaves it usable and accessible", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 960, height: 600 });
    await mockApi(page, { identityDelayMs: 600 });
    await page.goto("/entrar");
    await waitForScene(page);
    await fillAndSubmit(page);

    const cover = queryCover(page);

    await expect(cover).toHaveAttribute("data-state", "covering");
    await expect(cover).toHaveAttribute("aria-hidden", "true");
    await expect(cover).toHaveCSS("pointer-events", "none");
    await expect(
      page.getByRole("heading", { name: "Painel do comercial" }),
    ).toHaveCount(0);

    await expect(
      page.getByRole("heading", { name: "Painel do comercial" }),
    ).toBeVisible();
    await expect(cover).toHaveCount(0);
    await expectAccessible(page);
  });

  test("returns from Sair under a dark cover to the same scene, without a crossfade", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 960, height: 600 });
    await installDrawProbe(page);
    await mockApi(page);
    await page.goto("/entrar");
    await waitForScene(page);

    const canvas = page.locator(".stage canvas");

    // The usual arrival keeps a short crossfade.
    await expect(canvas).toHaveCSS("transition-duration", "0.45s");
    await canvas.evaluate((element) => {
      element.dataset.first = "true";
    });
    await fillAndSubmit(page);
    await expect(queryCover(page)).toHaveCount(0);
    // Nothing of the scene stays in an internal page.
    await expect(page.locator("canvas")).toHaveCount(0);
    // And the kept scene draws nothing while it is away.
    await page.waitForTimeout(500);

    const { draws } = await readProbe(page);

    await page.waitForTimeout(1_000);
    expect((await readProbe(page)).draws).toBe(draws);
    await page.getByRole("button", { name: "Sair" }).click();

    await expect(queryCover(page)).toHaveAttribute("data-kind", "dark");
    await expect(queryCover(page)).toHaveCSS(
      "background-color",
      "rgb(5, 10, 24)",
    );
    await waitForScene(page);

    await expect(canvas).toHaveAttribute("data-first", "true");
    await expect(canvas).toHaveCSS("transition-duration", "0s");
    await expect(queryCover(page)).toHaveCount(0, { timeout: 15_000 });
    await expectAccessible(page);
  });
});

test("shows no static picture while the 3D code loads", async ({ page }) => {
  await mockApi(page);
  // The chunk of the scene never arrives.
  await page.route("**/assets/create-scene-*.js", () => new Promise(() => {}));
  await page.goto("/entrar");

  const illustration = page.getByLabel(illustrationName);

  await expect(illustration).toHaveAttribute("data-scene", "loading");
  await expect(page.getByRole("img", { name: "DistriLux" })).toBeVisible();
  await expect(illustration.getByTestId("static-scene")).toHaveCount(0);
  await expectAccessible(page);
});

for (const [scheme, color] of [
  ["light", "rgb(244, 246, 250)"],
  // Regression coverage: the dark page does not change.
  ["dark", "rgb(10, 10, 10)"],
] as const) {
  test(`internal pages keep the ${scheme} page background`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await mockApi(page);
    await page.goto("/endereco-inexistente");
    await expect(page.getByRole("heading").first()).toBeVisible();

    expect(await background(page)).toBe(color);
  });
}

test.describe("reduced motion", () => {
  test.describe.configure({ timeout: 60_000 });

  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 960, height: 600 });
    await installDrawProbe(page);
    await mockApi(page);
  });

  async function expectStill(page: Page) {
    // Lets what was already requested finish.
    await page.waitForTimeout(1_500);

    const before = await readProbe(page);
    const picture = await page.getByLabel(illustrationName).screenshot();

    await page.waitForTimeout(1_000);

    expect(await readProbe(page)).toStrictEqual(before);
    expect(
      (await page.getByLabel(illustrationName).screenshot()).equals(picture),
      "two pictures one second apart are identical",
    ).toBe(true);
  }

  async function expectDrawing(page: Page) {
    const { draws } = await readProbe(page);

    await expect
      .poll(async () => (await readProbe(page)).draws, { timeout: 10_000 })
      .toBeGreaterThan(draws);
  }

  test("keeps a still scene that draws only when its content changes", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/entrar");
    await waitForScene(page);
    expect((await readProbe(page)).draws).toBeGreaterThan(0);
    await expectStill(page);

    // The pointer changes nothing.
    const { draws } = await readProbe(page);

    await page.mouse.move(100, 100, { steps: 4 });
    await page.mouse.move(400, 400, { steps: 4 });
    await page.waitForTimeout(500);
    expect((await readProbe(page)).draws).toBe(draws);

    // A new size is new content.
    await page.setViewportSize({ width: 900, height: 600 });
    await expect
      .poll(async () => (await readProbe(page)).draws)
      .toBeGreaterThan(draws);
    await expectStill(page);
  });

  test("follows a preference changed while the screen is open", async ({
    page,
  }) => {
    await page.goto("/entrar");
    await waitForScene(page);
    await expectDrawing(page);

    await page.emulateMedia({ reducedMotion: "reduce" });
    await expectStill(page);

    await page.emulateMedia({ reducedMotion: "no-preference" });
    await expectDrawing(page);
  });
});

// Layout of the stage 6 viewports.
for (const motion of ["no-preference", "reduce"] as const) {
  for (const picture of ["3D", "static"] as const) {
    test(`fits 390 px with the ${picture} illustration and motion ${motion}`, async ({
      page,
    }) => {
      test.setTimeout(60_000);
      await page.setViewportSize({ width: 390, height: 844 });
      await page.emulateMedia({ reducedMotion: motion });
      if (picture === "static") {
        await page.addInitScript(() => {
          Object.defineProperty(window, "WebGL2RenderingContext", {
            value: undefined,
          });
        });
      }
      await mockApi(page);
      await page.goto("/entrar");
      if (picture === "3D") await waitForScene(page);

      const expectFits = async () => {
        expect(
          await page.evaluate(
            () =>
              document.documentElement.scrollWidth -
              document.documentElement.clientWidth,
          ),
        ).toBeLessThanOrEqual(0);
        await expectAccessible(page);
      };
      const stage = (await page.getByLabel(illustrationName).boundingBox())!;
      const email = (await page
        .getByRole("textbox", { name: "E-mail corporativo" })
        .boundingBox())!;

      expect(stage.height).toBeLessThanOrEqual(330);
      expect(email.y).toBeGreaterThan(stage.y + stage.height);
      await expectFits();

      await fillAndSubmit(page, "wrong-password");
      await expect(page.getByRole("alert")).toHaveText(rejected);
      await expectFits();
    });
  }
}

test("places illustration and form side by side at 1440 × 900 without scroll", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await mockApi(page);
  await page.goto("/entrar");

  const stage = (await page.getByLabel(illustrationName).boundingBox())!;
  const form = (await page.locator("form").boundingBox())!;

  expect(stage.x).toBe(0);
  expect(stage.width / 1440).toBeCloseTo(0.6, 1);
  expect(form.x).toBeGreaterThanOrEqual(stage.width);
  expect(
    await page.evaluate(() => [
      document.documentElement.scrollWidth,
      document.documentElement.scrollHeight,
    ]),
  ).toStrictEqual([1440, 900]);
});
