import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { StrictMode } from "react";
import { expect, vi } from "vitest";

import { releaseKeptScene } from "@/features/auth/lib/mount-scene";
import { server } from "@/shared/testing/msw/server";

import { AppProviders } from "../providers";
import { router } from "../router";
import {
  buildUser,
  handleIdentity,
  loginUrl,
  signInHeading,
  unauthorized,
} from "./router-harness";

// What jsdom lacks. Tests change it before rendering.
export const browser = { prefersReducedMotion: false };

// The scene controller, faked because jsdom cannot render 3D.
export const sceneController = {
  setBusy: vi.fn(),
  connect: vi.fn(),
  contactPoint: vi.fn(() => ({ x: 612, y: 388 })),
  reset: vi.fn(),
  rewind: vi.fn<(isConnected: boolean) => void>(),
  isDrawable: vi.fn(() => true),
  dispose: vi.fn(),
};

export const createScene = vi.fn<
  (
    stage: HTMLElement,
    canvas: HTMLCanvasElement,
    options?: { startsConnected?: boolean },
  ) => typeof sceneController
>(() => sceneController);

export function stubBrowser() {
  browser.prefersReducedMotion = false;
  // A scene kept by an earlier test must not reach this one.
  releaseKeptScene();
  vi.clearAllMocks();
  vi.stubGlobal("matchMedia", (query: string) => ({
    get matches() {
      return query.includes("no-preference")
        ? !browser.prefersReducedMotion
        : query.includes("reduce") && browser.prefersReducedMotion;
    },
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

// Lets the screen load the fake scene: WebGL2 offered and the stage in view.
export function offerWebGL2() {
  vi.stubGlobal("WebGL2RenderingContext", class {});
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
    (() => ({
      getExtension: () => null,
    })) as unknown as HTMLCanvasElement["getContext"],
  );
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(private callback: IntersectionObserverCallback) {}
      observe(target: Element) {
        queueMicrotask(() =>
          this.callback(
            [{ target, isIntersecting: true } as IntersectionObserverEntry],
            this as unknown as IntersectionObserver,
          ),
        );
      }
      unobserve() {}
      disconnect() {}
    },
  );
}

// The real application composition, so that whatever sits above the router is
// part of what is tested.
export async function renderApp(path: string, { strict = false } = {}) {
  await act(() => router.navigate(path));

  const tree = <AppProviders />;

  render(strict ? <StrictMode>{tree}</StrictMode> : tree);

  return router;
}

// Taken before any test fakes the timers: the network still needs real time.
const realDelay = globalThis.setTimeout;

export function freezeTime() {
  vi.useFakeTimers({
    toFake: [
      "setTimeout",
      "clearTimeout",
      "requestAnimationFrame",
      "cancelAnimationFrame",
      "performance",
      "Date",
    ],
  });
}

export const advance = (ms: number) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });

// Lets requests and rendering finish while the faked time stands still.
export async function settleUntil(isDone: () => boolean, what: string) {
  for (let turn = 0; turn < 100 && !isDone(); turn++) {
    await act(() => new Promise<void>((resolve) => realDelay(resolve, 5)));
    await advance(0);
  }

  expect(isDone(), what).toBe(true);
}

export const settle = async () => {
  for (let turn = 0; turn < 10; turn++) {
    await act(() => new Promise<void>((resolve) => realDelay(resolve, 5)));
    await advance(0);
  }
};

export const queryCover = () => screen.queryByTestId("connection-cover");

export function expectCover(kind: "flash" | "plain" | "dark", state: string) {
  const cover = queryCover();

  expect(cover, "the cover is shown").not.toBeNull();
  expect(cover).toHaveAttribute("data-kind", kind);
  expect(cover).toHaveAttribute("data-state", state);
  expect(cover).toHaveAttribute("aria-hidden", "true");
}

export const expectNoCover = () =>
  expect(queryCover(), "no cover is shown").toBeNull();

// One animation frame of the faked clock.
export const FRAME = 17;

// From the first frame of the fade: still there shortly before its end, gone
// shortly after it.
export async function expectFadeToLast(ms: number) {
  await advance(ms - 2 * FRAME);
  expect(queryCover(), `still fading before ${ms} ms`).not.toBeNull();
  await advance(3 * FRAME);
  expectNoCover();
}

export async function fillSignIn() {
  await screen.findByRole("heading", { name: signInHeading });

  const actor = userEvent.setup();

  await actor.type(
    screen.getByRole("textbox", { name: "E-mail corporativo" }),
    "user@example.com",
  );
  await actor.type(screen.getByLabelText("Senha"), "test-password");
}

export const submitFilledForm = () =>
  fireEvent.submit(
    screen
      .getByRole("textbox", { name: "E-mail corporativo" })
      .closest("form")!,
  );

// From here on the server accepts the credentials and holds every identity
// check until the test answers it.
export function holdDestinationIdentity(role = "MANAGER") {
  const answer = Promise.withResolvers<Response>();
  const requests = handleIdentity(async () => (await answer.promise).clone());

  server.use(
    http.post(loginUrl, () => HttpResponse.json({ user: buildUser(role) })),
  );

  return {
    requests,
    confirm: () => answer.resolve(HttpResponse.json(buildUser(role))),
    respond: (response: Response) => answer.resolve(response),
  };
}

export async function openAnonymousSignIn() {
  handleIdentity(unauthorized);

  const router = await renderApp("/entrar");

  await fillSignIn();

  return router;
}

export async function waitForReadyScene() {
  await settleUntil(() => {
    vi.advanceTimersByTime(1);

    return (
      document.querySelector(".stage")?.getAttribute("data-scene") === "ready"
    );
  }, "the 3D scene is ready");
}
