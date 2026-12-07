import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

const illustrationName = "Ilustração: plugue DistriLux diante de uma tomada";

type Probe = {
  // Draw calls that reach the screen, so shadow and environment passes are out.
  draws: number;
  frameRequests: number;
  // Every different camera view drawn to the screen.
  views: { at: number; matrix: number[] }[];
  isHidden: boolean;
};

declare global {
  interface Window {
    motionProbe: Probe;
  }
}

// Simulated API: these tests prove nothing about cookies, CORS or the backend.
async function mockAnonymousApi(page: Page) {
  await page.route("**/api/v1/**", async (route) => {
    await route.fulfill({
      status: 401,
      headers: {
        "access-control-allow-origin": new URL(page.url()).origin,
        "access-control-allow-credentials": "true",
      },
      json: { title: "Unauthorized", status: 401 },
    });
  });
}

// Watches the real scene from outside, through the browser APIs it draws with.
// Page visibility is controlled here, since a headless tab is never hidden.
async function installProbe(page: Page, { isHidden = false } = {}) {
  await page.addInitScript((startsHidden) => {
    const probe: Probe = {
      draws: 0,
      frameRequests: 0,
      views: [],
      isHidden: startsHidden,
    };

    window.motionProbe = probe;
    Object.defineProperty(document, "hidden", { get: () => probe.isHidden });
    Object.defineProperty(document, "visibilityState", {
      get: () => (probe.isHidden ? "hidden" : "visible"),
    });

    const requestFrame = window.requestAnimationFrame.bind(window);

    window.requestAnimationFrame = (callback) => {
      probe.frameRequests += 1;

      return requestFrame(callback);
    };

    type Method = (this: unknown, ...args: unknown[]) => unknown;

    const gl = WebGL2RenderingContext.prototype as unknown as Record<
      string,
      Method
    >;
    const offScreen = new WeakSet<object>();
    const viewLocations = new WeakSet<object>();
    const wrap = (
      name: string,
      observe: (context: object, args: unknown[], result: unknown) => void,
    ) => {
      const original = gl[name]!;

      gl[name] = function (...args) {
        const result = original.apply(this, args);

        observe(this as object, args, result);

        return result;
      };
    };

    wrap("bindFramebuffer", (context, [target, framebuffer]) => {
      // READ_FRAMEBUFFER does not change where drawing goes.
      if (target === 0x8ca8) return;
      if (framebuffer) offScreen.add(context);
      else offScreen.delete(context);
    });
    for (const name of [
      "drawArrays",
      "drawElements",
      "drawArraysInstanced",
      "drawElementsInstanced",
    ]) {
      wrap(name, (context) => {
        if (!offScreen.has(context)) probe.draws += 1;
      });
    }
    wrap("getUniformLocation", (_, [, name], location) => {
      if (name === "viewMatrix" && location) {
        viewLocations.add(location as object);
      }
    });
    wrap("uniformMatrix4fv", (context, [location, , data]) => {
      if (offScreen.has(context) || !viewLocations.has(location as object)) {
        return;
      }

      const matrix = Array.from(data as Float32Array).slice(0, 16);
      const last = probe.views.at(-1)?.matrix;

      if (!last || matrix.some((value, i) => value !== last[i])) {
        probe.views.push({ at: performance.now(), matrix });
      }
    });
  }, isHidden);
}

async function openSignIn(page: Page) {
  await page.goto("/entrar");
  await expect(page.getByLabel(illustrationName)).toHaveAttribute(
    "data-scene",
    "ready",
    { timeout: 30_000 },
  );
  // Without a first picture the probe would be watching nothing.
  await expect
    .poll(() => page.evaluate(() => window.motionProbe.views.length))
    .toBeGreaterThan(0);
}

const readCounts = (page: Page) =>
  page.evaluate(() => ({
    draws: window.motionProbe.draws,
    frameRequests: window.motionProbe.frameRequests,
  }));

// Two separate increases: one late redraw does not count as animation.
async function expectAnimating(page: Page) {
  for (let increase = 0; increase < 2; increase++) {
    const { draws } = await readCounts(page);

    await expect
      .poll(async () => (await readCounts(page)).draws, {
        message: "the scene keeps drawing frames",
        timeout: 5_000,
      })
      .toBeGreaterThan(draws);
  }
}

async function expectSuspended(page: Page) {
  // Lets a frame that was already requested finish.
  await page.waitForTimeout(500);

  const before = await readCounts(page);

  await page.waitForTimeout(1_500);
  expect(await readCounts(page)).toStrictEqual(before);
}

async function setTabHidden(page: Page, isHidden: boolean) {
  await page.evaluate((hidden) => {
    window.motionProbe.isHidden = hidden;
    document.dispatchEvent(new Event("visibilitychange"));
  }, isHidden);
}

async function scrollIllustrationOutOfView(page: Page) {
  await page.evaluate(() => {
    const spacer = document.createElement("div");

    spacer.style.height = "300vh";
    document.body.append(spacer);
    window.scrollTo(0, document.body.scrollHeight);
  });
  await expect(page.getByLabel(illustrationName)).not.toBeInViewport();
}

async function scrollIllustrationBack(page: Page) {
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(page.getByLabel(illustrationName)).toBeInViewport();
}

const currentView = (page: Page) =>
  page.evaluate(() => window.motionProbe.views.at(-1)!.matrix);

// How far apart two camera views are.
const distance = (a: number[], b: number[]) =>
  Math.max(...a.map((value, i) => Math.abs(value - b[i]!)));

// The direction from the scene to the camera, in degrees. The third row of the
// column-major view matrix is the camera's own backward axis in the world.
function viewAngles(matrix: number[]) {
  const [x, y, z] = [matrix[2]!, matrix[6]!, matrix[10]!];
  const degrees = 180 / Math.PI;

  return {
    sideways: Math.atan2(x, z) * degrees,
    vertical: Math.asin(y) * degrees,
  };
}

const MOVED = 0.005;
const STILL = 0.002;

// Waits for the camera to stop, whatever the plug is doing.
async function settledView(page: Page) {
  let view = await currentView(page);

  await expect
    .poll(
      async () => {
        const previous = view;

        view = await currentView(page);

        return distance(previous, view);
      },
      { intervals: [1_000], timeout: 20_000 },
    )
    .toBeLessThan(STILL / 4);

  return view;
}

// The introduction is the only camera motion without any input.
async function expectIntroduction(page: Page) {
  await page.waitForTimeout(2_500);

  const rest = await settledView(page);
  const views = await page.evaluate(() => window.motionProbe.views);
  const away = views.filter((view) => distance(view.matrix, rest) > MOVED);

  // The first picture, at scene time zero, is away from rest by construction.
  // On a slow machine it may be the only one drawn during the introduction.
  expect(
    away.length,
    "the camera travels during the introduction",
  ).toBeGreaterThan(0);

  return rest;
}

test.describe("illustration motion at rest", () => {
  // Software WebGL compiles shaders slowly on the first scene.
  test.describe.configure({ timeout: 60_000 });

  test.beforeEach(async ({ page }) => {
    await mockAnonymousApi(page);
  });

  test("draws no frames while scrolled out of view, then resumes", async ({
    page,
  }) => {
    await installProbe(page);
    await openSignIn(page);
    await expectAnimating(page);

    await scrollIllustrationOutOfView(page);
    await expectSuspended(page);

    await scrollIllustrationBack(page);
    await expectAnimating(page);
  });

  test("draws no frames while the tab is hidden, then resumes", async ({
    page,
  }) => {
    await installProbe(page);
    await openSignIn(page);
    await expectAnimating(page);

    await setTabHidden(page, true);
    await expectSuspended(page);

    await setTabHidden(page, false);
    await expectAnimating(page);
  });

  test("stays suspended until it is both on screen and in a visible tab", async ({
    page,
  }) => {
    await installProbe(page);
    await openSignIn(page);
    await expectAnimating(page);

    await scrollIllustrationOutOfView(page);
    await setTabHidden(page, true);
    await setTabHidden(page, false);
    await expectSuspended(page);

    await setTabHidden(page, true);
    await scrollIllustrationBack(page);
    await expectSuspended(page);

    await setTabHidden(page, false);
    await expectAnimating(page);
  });

  test("does not start animating in a tab that opens hidden", async ({
    page,
  }) => {
    await installProbe(page, { isHidden: true });
    await openSignIn(page);
    await expectSuspended(page);

    await setTabHidden(page, false);
    await expectAnimating(page);
  });

  test("plays the introduction once per visit", async ({ page }) => {
    await installProbe(page);
    await openSignIn(page);

    const rest = await expectIntroduction(page);
    const seen = await page.evaluate(() => window.motionProbe.views.length);

    await setTabHidden(page, true);
    await page.waitForTimeout(1_000);
    await setTabHidden(page, false);
    // Submitted by keyboard, so that no pointer moves the camera.
    await page.getByRole("button", { name: "Entrar" }).press("Enter");
    await expect(page.getByRole("alert")).toHaveText(
      "Informe seu e-mail corporativo.",
    );
    await expectAnimating(page);
    await page.waitForTimeout(1_000);

    const later = await page.evaluate(
      (from) => window.motionProbe.views.slice(from),
      seen,
    );

    for (const { matrix } of later) {
      expect(distance(matrix, rest)).toBeLessThan(STILL);
    }
  });

  test("keeps the introduction's duration at a low frame rate", async ({
    page,
  }) => {
    // A small page keeps the cost of each software-rendered frame low.
    await page.setViewportSize({ width: 640, height: 480 });
    await installProbe(page);
    // At most 2.5 frames per second.
    await page.addInitScript(() => {
      const requestFrame = window.requestAnimationFrame.bind(window);
      const pending = new Map<number, number>();
      let lastHandle = 0;

      window.requestAnimationFrame = (callback) => {
        const handle = ++lastHandle;

        pending.set(
          handle,
          window.setTimeout(() => requestFrame(callback), 400),
        );

        return handle;
      };
      window.cancelAnimationFrame = (handle) =>
        window.clearTimeout(pending.get(handle));
    });
    await openSignIn(page);
    // Long enough to see a slowed introduction still moving.
    await page.waitForTimeout(12_000);

    const views = await page.evaluate(() => window.motionProbe.views);
    const rest = views.at(-1)!.matrix;
    const away = views.filter((view) => distance(view.matrix, rest) > MOVED);

    expect(
      away.length,
      "the camera travels during the introduction",
    ).toBeGreaterThan(0);
    // 2 s of introduction. Adding up capped frame steps, it would still be
    // moving when the observation ends.
    expect(away.at(-1)!.at - views[0]!.at).toBeLessThan(5_000);
  });

  test("turns 6.65° and 4.13° towards the corners of the illustration", async ({
    page,
  }) => {
    await installProbe(page);
    await openSignIn(page);
    await page.waitForTimeout(2_500);

    const rest = viewAngles(await settledView(page));
    const box = (await page.getByLabel(illustrationName).boundingBox())!;

    for (const [corner, x, y] of [
      ["top left", -1, -1],
      ["bottom right", 1, 1],
    ] as const) {
      // One pixel inside the edge.
      await page.mouse.move(
        box.x + 1 + ((x + 1) / 2) * (box.width - 2),
        box.y + 1 + ((y + 1) / 2) * (box.height - 2),
        { steps: 4 },
      );
      await expect
        .poll(
          async () =>
            Math.abs(
              viewAngles(await currentView(page)).sideways - rest.sideways,
            ),
          { message: "the camera follows the mouse", timeout: 5_000 },
        )
        .toBeGreaterThan(1);

      const angles = viewAngles(await settledView(page));

      expect
        .soft(
          Math.abs(angles.sideways - rest.sideways + x * 6.65),
          `sideways in the ${corner} corner: ${angles.sideways - rest.sideways}`,
        )
        .toBeLessThan(0.2);
      expect
        .soft(
          Math.abs(angles.vertical - rest.vertical + y * 4.13),
          `vertical in the ${corner} corner: ${angles.vertical - rest.vertical}`,
        )
        .toBeLessThan(0.2);
    }

    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();

    expect(violations).toEqual([]);
  });

  test("follows a mouse pointer, but not touch or pen", async ({ page }) => {
    await installProbe(page);
    await openSignIn(page);
    await page.waitForTimeout(2_500);

    const rest = await settledView(page);
    const box = (await page.getByLabel(illustrationName).boundingBox())!;
    const corner = {
      x: box.x + box.width * 0.95,
      y: box.y + box.height * 0.9,
    };

    // The mouse comes first: it proves that this test can see the parallax.
    await page.mouse.move(corner.x, corner.y, { steps: 4 });
    await expect
      .poll(async () => distance(await currentView(page), rest), {
        message: "the camera follows the mouse",
        timeout: 5_000,
      })
      .toBeGreaterThan(MOVED);

    // Leaving the illustration brings the camera back.
    await page.mouse.move(box.x + box.width + 200, corner.y);
    await expect
      .poll(async () => distance(await currentView(page), rest), {
        timeout: 15_000,
      })
      .toBeLessThan(STILL);

    for (const pointerType of ["touch", "pen"]) {
      await page.locator(".stage canvas").dispatchEvent("pointermove", {
        pointerType,
        clientX: corner.x,
        clientY: corner.y,
        bubbles: true,
      });
      await page.waitForTimeout(1_500);
      expect(
        distance(await currentView(page), rest),
        `the camera ignores ${pointerType}`,
      ).toBeLessThan(STILL);
    }
  });
});
