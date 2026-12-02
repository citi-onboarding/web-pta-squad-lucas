import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/shared/lib/api/errors";
import { TestProviders } from "@/shared/testing/test-providers";

import { SignInScreen } from "../components/sign-in-screen";
import type { User } from "../types/user";

const user: User = {
  id: "3f0c8a52-6d1e-4b7a-9c43-2a5e8f1b7d90",
  name: "Test User",
  email: "user@example.com",
  role: "MANAGER",
  erpSellerName: null,
};

const contactPoint = { x: 612, y: 388 };

// The scene controller of designs D1 and D5, faked because jsdom cannot render
// 3D. It never draws, so no test here depends on frames.
function buildController() {
  return {
    setBusy: vi.fn(),
    connect: vi.fn<(startedAt: number) => void>(),
    contactPoint: vi.fn(() => contactPoint),
    reset: vi.fn(),
    rewind: vi.fn<(isConnected: boolean) => void>(),
    isDrawable: vi.fn(() => true),
    dispose: vi.fn(),
  };
}

type Controller = ReturnType<typeof buildController>;

function fakeScene() {
  const controller = buildController();
  const createScene = vi.fn<
    (stage: HTMLElement, canvas: HTMLCanvasElement) => Controller
  >(() => controller);
  const loadScene = vi.fn(async () => ({ createScene }));

  return { controller, createScene, loadScene };
}

// The browser APIs that decide whether the sequence runs. jsdom lacks them.
const browser = { isInView: true, prefersReducedMotion: false };

const observers = new Set<FakeIntersectionObserver>();

class FakeIntersectionObserver {
  private targets = new Set<Element>();

  constructor(private callback: IntersectionObserverCallback) {
    observers.add(this);
  }

  observe(target: Element) {
    this.targets.add(target);
    // The real one reports the current state right after it starts observing.
    queueMicrotask(() => this.report());
  }

  unobserve(target: Element) {
    this.targets.delete(target);
  }

  disconnect() {
    this.targets.clear();
    observers.delete(this);
  }

  report() {
    if (!this.targets.size) return;

    const entries = [...this.targets].map(
      (target) =>
        ({
          target,
          isIntersecting: browser.isInView,
          intersectionRatio: browser.isInView ? 1 : 0,
        }) as IntersectionObserverEntry,
    );

    this.callback(entries, this as unknown as IntersectionObserver);
  }
}

function setInView(isInView: boolean) {
  act(() => {
    browser.isInView = isInView;
    observers.forEach((observer) => observer.report());
  });
}

function setTabHidden() {
  vi.spyOn(document, "hidden", "get").mockReturnValue(true);
  vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
  fireEvent(document, new Event("visibilitychange"));
}

beforeEach(() => {
  browser.isInView = true;
  browser.prefersReducedMotion = false;
  vi.stubGlobal("WebGL2RenderingContext", class {});
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
    (() => ({
      getExtension: () => null,
    })) as unknown as HTMLCanvasElement["getContext"],
  );
  vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver);
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query.includes("no-preference")
      ? !browser.prefersReducedMotion
      : query.includes("prefers-reduced-motion") &&
        browser.prefersReducedMotion,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  observers.clear();
});

type RenderOptions = {
  loadScene: () => Promise<{
    createScene: (stage: HTMLElement, canvas: HTMLCanvasElement) => Controller;
  }>;
};

function renderScreen({ loadScene }: RenderOptions) {
  const answer = Promise.withResolvers<User>();
  // When each callback ran, in milliseconds since the acceptance.
  const ran: { contact: number[]; reveal: number[] } = {
    contact: [],
    reveal: [],
  };
  let acceptedAt = Number.NaN;
  const since = () => performance.now() - acceptedAt;
  const authenticate = vi.fn(() => answer.promise);
  const onContact = vi.fn<(point: { x: number; y: number }) => void>(() => {
    ran.contact.push(since());
  });
  const onReveal = vi.fn<(signedIn: User) => void>(() => {
    ran.reveal.push(since());
  });
  // The props are spread, so that the compiler accepts the ones not declared.
  const props = {
    authenticate,
    onContact,
    onReveal,
    loadScene,
  };
  const view = render(
    <TestProviders>
      <SignInScreen {...props} />
    </TestProviders>,
  );

  // Lets the time that passed be advanced by hand.
  const advance = (ms: number) =>
    act(async () => {
      await vi.advanceTimersByTimeAsync(ms);
    });

  return {
    ...props,
    ran,
    advance,
    unmount: view.unmount,
    // Fills the form with real timers, then freezes time and submits.
    async submit() {
      const actor = userEvent.setup();

      await actor.type(
        screen.getByRole("textbox", { name: "E-mail corporativo" }),
        user.email,
      );
      await actor.type(screen.getByLabelText("Senha"), "test-password");
      vi.useFakeTimers({
        toFake: ["setTimeout", "clearTimeout", "performance"],
      });
      await act(async () => {
        submitAgain();
      });
      await advance(5);
    },
    // The server accepts the credentials. One millisecond is enough for the
    // answer to reach the screen.
    async accept() {
      acceptedAt = performance.now();
      await act(async () => answer.resolve(user));
      await advance(1);
    },
    async reject(error: Error) {
      await act(async () => answer.reject(error));
      await advance(1);
    },
  };
}

function submitAgain() {
  fireEvent.submit(
    screen
      .getByRole("textbox", { name: "E-mail corporativo" })
      .closest("form")!,
  );
}

async function renderReady() {
  const scene = fakeScene();
  const view = renderScreen(scene);

  await waitFor(() =>
    expect(
      screen.getByLabelText(/Ilustração: plugue DistriLux/),
    ).toHaveAttribute("data-scene", "ready"),
  );

  return { ...view, scene, controller: scene.controller };
}

// Within the two milliseconds the answer takes to reach the screen.
function expectRanAt(times: number[], expected: number) {
  expect(times).toHaveLength(1);
  expect(times[0]).toBeGreaterThanOrEqual(expected);
  expect(times[0]).toBeLessThanOrEqual(expected + 2);
}

describe("connection sequence after accepted credentials", () => {
  it("connects once, and only after the server accepts", async () => {
    const view = await renderReady();

    await view.submit();
    submitAgain();
    await view.advance(1_000);
    expect(view.controller.connect).not.toHaveBeenCalled();

    await view.accept();
    expect(view.controller.connect).toHaveBeenCalledTimes(1);

    // Submitting during the sequence neither signs in nor connects again.
    submitAgain();
    await view.advance(100);
    submitAgain();
    expect(screen.getByRole("button", { name: "Entrando…" })).toBeDisabled();
    await view.advance(1_000);

    expect(view.authenticate).toHaveBeenCalledTimes(1);
    expect(view.controller.connect).toHaveBeenCalledTimes(1);
    expect(view.onReveal).toHaveBeenCalledTimes(1);
  });

  it("gives the scene the instant the sequence is measured from", async () => {
    const view = await renderReady();

    await view.submit();

    const before = performance.now();

    await view.accept();

    expect(view.controller.connect).toHaveBeenCalledTimes(1);

    const [startedAt] = view.controller.connect.mock.calls[0]!;

    expect(startedAt).toBeGreaterThanOrEqual(before);
    expect(startedAt).toBeLessThanOrEqual(performance.now());
  });

  it("calls the contact at 350 ms and the destination at 420 ms", async () => {
    const view = await renderReady();

    await view.submit();
    await view.accept();
    await view.advance(1_000);

    expectRanAt(view.ran.reveal, 420);
    expect(view.onReveal.mock.calls[0]?.[0]).toStrictEqual(user);
    expectRanAt(view.ran.contact, 350);
    expect(view.onContact.mock.calls[0]?.[0]).toStrictEqual(contactPoint);
  });

  it("reaches the destination when no frame is ever drawn", async () => {
    const view = await renderReady();

    await view.submit();
    // From the acceptance on, the browser runs no animation frame.
    vi.stubGlobal("requestAnimationFrame", () => 0);
    await view.accept();
    await view.advance(1_000);

    expectRanAt(view.ran.contact, 350);
    expectRanAt(view.ran.reveal, 420);
  });

  it("reaches the destination at 420 ms when 3D stops during the sequence", async () => {
    const view = await renderReady();
    const canvas = view.scene.createScene.mock.calls[0]![1];

    await view.submit();
    await view.accept();
    await view.advance(100);
    act(() => {
      fireEvent(canvas, new Event("webglcontextlost"));
    });
    await view.advance(1_000);

    expect(view.controller.dispose).toHaveBeenCalledTimes(1);
    expectRanAt(view.ran.reveal, 420);
    // A released scene has no contact point to give.
    expect(view.onContact).not.toHaveBeenCalled();
  });

  it("calls nothing after the screen is left during the sequence", async () => {
    const view = await renderReady();

    await view.submit();
    await view.accept();
    await view.advance(100);
    view.unmount();
    await view.advance(1_000);

    expect(view.onContact).not.toHaveBeenCalled();
    expect(view.onReveal).not.toHaveBeenCalled();
  });

  it("runs the sequence for a scene that is back in view", async () => {
    const view = await renderReady();

    setInView(false);
    setInView(true);
    await view.submit();
    await view.accept();
    await view.advance(1_000);

    expect(view.controller.connect).toHaveBeenCalledTimes(1);
    expectRanAt(view.ran.reveal, 420);
  });

  it("keeps no scene that finishes loading after the acceptance", async () => {
    const scene = fakeScene();
    const chunk = Promise.withResolvers<{
      createScene: (typeof scene)["createScene"];
    }>();
    const view = renderScreen({ loadScene: () => chunk.promise });

    // Lets the screen request the chunk before time is frozen.
    await act(() => new Promise((resolve) => setTimeout(resolve, 100)));
    await view.submit();
    await view.accept();
    expectRanAt(view.ran.reveal, 0);

    await act(async () => chunk.resolve({ createScene: scene.createScene }));
    await view.advance(1_000);

    // Either never created, or released right away.
    expect(scene.controller.dispose.mock.calls.length).toBe(
      scene.createScene.mock.calls.length,
    );
    expect(scene.controller.connect).not.toHaveBeenCalled();
    expect(
      screen.getByLabelText(/Ilustração: plugue DistriLux/),
    ).toHaveAttribute("data-scene", "loading");
  });
});

// Regression coverage until Green: today every destination is immediate.
describe("skipping the connection sequence", () => {
  const skips = [
    {
      when: "the scene cannot be drawn",
      arrange: (controller: Controller) => {
        controller.isDrawable.mockReturnValue(false);
      },
      mayConnect: false,
    },
    {
      when: "the illustration is out of view",
      arrange: () => setInView(false),
      mayConnect: false,
    },
    {
      when: "the tab is hidden",
      arrange: () => setTabHidden(),
      mayConnect: false,
    },
    {
      when: "reduced motion is preferred",
      arrange: () => {
        browser.prefersReducedMotion = true;
      },
      // Stage 6 shows the plug already plugged in, which may take a call.
      mayConnect: true,
    },
  ];

  it.each(skips)(
    "reveals the destination at once when $when",
    async ({ arrange, mayConnect }) => {
      const view = await renderReady();

      arrange(view.controller);
      await view.submit();
      await view.accept();

      expectRanAt(view.ran.reveal, 0);
      await view.advance(1_000);
      expect(view.onReveal).toHaveBeenCalledTimes(1);
      expect(view.onContact).not.toHaveBeenCalled();
      if (!mayConnect) {
        expect(view.controller.connect).not.toHaveBeenCalled();
      }
    },
  );

  it("reveals the destination at once while the scene is not ready", async () => {
    const view = renderScreen({
      loadScene: () => new Promise<never>(() => {}),
    });

    await view.submit();
    await view.accept();

    expectRanAt(view.ran.reveal, 0);
    await view.advance(1_000);
    expect(view.onReveal).toHaveBeenCalledTimes(1);
    expect(view.onContact).not.toHaveBeenCalled();
  });
});

// Regression coverage: a failure never connects.
describe("failures never connect", () => {
  const answered = (status: number) =>
    new ApiError("Failed", {
      status,
      url: "https://api.invalid/api/v1/auth/login",
      body: null,
    });

  it.each([
    { failure: "rejected credentials", error: answered(401) },
    { failure: "a refused request", error: answered(400) },
    { failure: "too many attempts", error: answered(429) },
    { failure: "a server failure", error: answered(500) },
    { failure: "no connection", error: new TypeError("Failed to fetch") },
  ])("starts no sequence after $failure", async ({ error }) => {
    const view = await renderReady();

    await view.submit();
    await view.reject(error);
    await view.advance(1_000);

    expect(view.authenticate).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("alert")).not.toBeEmptyDOMElement();
    expect(view.controller.connect).not.toHaveBeenCalled();
    expect(view.onContact).not.toHaveBeenCalled();
    expect(view.onReveal).not.toHaveBeenCalled();
  });

  it("starts no sequence after an invalid submission", async () => {
    const view = await renderReady();

    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Entrar" }));
    await screen.findByText("Informe seu e-mail corporativo.");

    expect(view.authenticate).not.toHaveBeenCalled();
    expect(view.controller.connect).not.toHaveBeenCalled();
    expect(view.onReveal).not.toHaveBeenCalled();
  });
});
