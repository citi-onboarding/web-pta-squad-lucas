import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/shared/lib/api/errors";
import { TestProviders } from "@/shared/testing/test-providers";

import { SignInScreen } from "../components/sign-in-screen";
import type { User } from "../types/user";

const illustrationName = "Ilustração: plugue DistriLux diante de uma tomada";

const user: User = {
  id: "3f0c8a52-6d1e-4b7a-9c43-2a5e8f1b7d90",
  name: "Test User",
  email: "user@example.com",
  role: "MANAGER",
  erpSellerName: null,
};

// The scene controller of designs D1 and D5, faked because jsdom cannot render 3D.
function buildController() {
  return {
    setBusy: vi.fn(),
    connect: vi.fn(),
    contactPoint: vi.fn(() => ({ x: 0, y: 0 })),
    reset: vi.fn(),
    rewind: vi.fn<(isConnected: boolean) => void>(),
    isDrawable: vi.fn(() => true),
    dispose: vi.fn(),
  };
}

type Controller = ReturnType<typeof buildController>;

function fakeScene() {
  const createScene = vi.fn<
    (stage: HTMLElement, canvas: HTMLCanvasElement) => Controller
  >(() => buildController());
  const loadScene = vi.fn(async () => ({ createScene }));
  const controllers = () =>
    createScene.mock.results
      .filter((result) => result.type === "return")
      .map((result) => result.value as Controller);

  return {
    createScene,
    loadScene,
    controllers,
    liveScenes: () =>
      controllers().filter(
        (controller) => controller.dispose.mock.calls.length === 0,
      ).length,
  };
}

type Scene = ReturnType<typeof fakeScene>;

// jsdom has no WebGL: these two browser APIs decide whether 3D is offered.
function offerWebGL2() {
  vi.stubGlobal("WebGL2RenderingContext", class {});
  stubCanvasContexts(() => true);
}

function stubCanvasContexts(isOffered: (type: string) => boolean) {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(((
    type: string,
  ) =>
    isOffered(type)
      ? { getExtension: () => null }
      : null) as HTMLCanvasElement["getContext"]);
}

// The screen does not declare `loadScene` yet. The props are spread, so the
// compiler accepts the extra one today and checks its type once it exists.
type SceneModule = {
  createScene: (stage: HTMLElement, canvas: HTMLCanvasElement) => Controller;
};

type RenderOptions = {
  loadScene: () => Promise<SceneModule>;
  authenticate?: () => Promise<User>;
  strict?: boolean;
  entry?: "signed-out";
};

function renderScreen({
  loadScene,
  authenticate = () => Promise.resolve(user),
  strict = false,
  entry,
}: RenderOptions) {
  const onReveal = vi.fn<(signedIn: User) => void>();
  const onStagePainted = vi.fn<() => void>();
  // Spread, so that the compiler accepts a prop the screen does not declare yet.
  const props = {
    authenticate: vi.fn(authenticate),
    onReveal,
    onStagePainted,
    loadScene,
    entry,
  };
  const tree = (
    <TestProviders>
      <SignInScreen {...props} />
    </TestProviders>
  );
  const view = render(strict ? <StrictMode>{tree}</StrictMode> : tree);

  return { ...props, unmount: view.unmount };
}

async function signIn(password = "test-password") {
  const actor = userEvent.setup();

  await actor.type(
    screen.getByRole("textbox", { name: "E-mail corporativo" }),
    user.email,
  );
  await actor.type(screen.getByLabelText("Senha"), password);
  await actor.click(screen.getByRole("button", { name: "Entrar" }));
}

async function expectSignInToComplete(screenProps: {
  authenticate: ReturnType<typeof vi.fn>;
  onReveal: ReturnType<typeof vi.fn>;
}) {
  await signIn();

  await waitFor(() => expect(screenProps.onReveal).toHaveBeenCalled());
  expect(screenProps.authenticate.mock.calls[0]?.[0]).toStrictEqual({
    email: user.email,
    password: "test-password",
  });
  expect(screenProps.onReveal.mock.calls[0]?.[0]).toStrictEqual(user);
}

function getIllustration() {
  return screen.getByLabelText(illustrationName);
}

// The stage tells which picture it shows, since jsdom applies no stylesheet.
function expectPicture(picture: "loading" | "ready" | "fallback") {
  expect(getIllustration()).toHaveAttribute("data-scene", picture);
}

function expectStaticImage() {
  expectPicture("fallback");
  expect(getIllustration()).toContainElement(
    screen.getByTestId("static-scene"),
  );
}

async function waitForReadyScene(scene: Scene) {
  await waitFor(() => expect(scene.createScene).toHaveBeenCalled());
  await waitFor(() => expectPicture("ready"));
}

// Long enough for an effect or a promise that should do nothing to run.
function settle() {
  return act(() => new Promise((resolve) => setTimeout(resolve, 100)));
}

const neverLoads = () => new Promise<never>(() => {});

const unavailable = [
  {
    cause: "the browser has no WebGL2",
    arrange: () => {
      vi.unstubAllGlobals();
      stubCanvasContexts(() => false);

      return fakeScene();
    },
    attempted: () => null,
  },
  {
    cause: "only WebGL1 can be created",
    arrange: () => {
      stubCanvasContexts((type) => type !== "webgl2");

      return fakeScene();
    },
    attempted: () => null,
  },
  {
    cause: "the 3D code fails to load",
    arrange: () => {
      const scene = fakeScene();

      scene.loadScene.mockRejectedValue(new TypeError("Failed to fetch"));

      return scene;
    },
    attempted: (scene: Scene) => scene.loadScene,
  },
  {
    cause: "the scene cannot be created",
    arrange: () => {
      const scene = fakeScene();

      scene.createScene.mockImplementation(() => {
        throw new Error("Error creating WebGL context.");
      });

      return scene;
    },
    attempted: (scene: Scene) => scene.createScene,
  },
];

beforeEach(offerWebGL2);

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("sign-in illustration", () => {
  it("shows only the stage and the brand while the 3D scene is loading", async () => {
    const screenProps = renderScreen({ loadScene: neverLoads });

    await settle();

    expectPicture("loading");
    expect(screen.queryByTestId("static-scene")).not.toBeInTheDocument();
    expect(screen.getByRole("img", { name: "DistriLux" })).toBeInTheDocument();
    expect(screenProps.onStagePainted).not.toHaveBeenCalled();
  });

  it("shows the scene, never the static image, once it is ready", async () => {
    const scene = fakeScene();

    renderScreen(scene);

    await waitForReadyScene(scene);
    expect(scene.loadScene).toHaveBeenCalledTimes(1);
    expect(scene.createScene).toHaveBeenCalledTimes(1);

    const [stage, canvas] = scene.createScene.mock.calls[0]!;

    expect(getIllustration()).toContainElement(canvas);
    expect(stage).toContainElement(canvas);
    expect(canvas).toBeInstanceOf(HTMLCanvasElement);
    expect(screen.queryByTestId("static-scene")).not.toBeInTheDocument();
  });

  it("reports the picture of a ready scene as painted", async () => {
    const scene = fakeScene();
    const screenProps = renderScreen(scene);

    await waitForReadyScene(scene);

    await waitFor(() =>
      expect(screenProps.onStagePainted).toHaveBeenCalledTimes(1),
    );
  });

  it("is labelled and hides its drawings from assistive technology", async () => {
    const scene = fakeScene();

    renderScreen(scene);
    await waitForReadyScene(scene);

    expect(screen.getAllByLabelText(illustrationName)).toHaveLength(1);
    // The label must not swallow the brand shown over the illustration.
    expect(screen.getByRole("img", { name: "DistriLux" })).toBeInTheDocument();

    const drawings = document.querySelectorAll("canvas, svg");

    expect(document.querySelector("canvas")).not.toBeNull();

    for (const drawing of drawings) {
      expect(drawing.closest('[aria-hidden="true"]')).not.toBeNull();
    }
  });

  it.each(unavailable)(
    "shows the static image when $cause",
    async ({ arrange, attempted }) => {
      const scene = arrange();

      const screenProps = renderScreen(scene);

      const attempt = attempted(scene);

      if (attempt) {
        await waitFor(() => expect(attempt).toHaveBeenCalled());
      }

      await settle();

      expectStaticImage();
      await waitFor(() =>
        expect(screenProps.onStagePainted).toHaveBeenCalled(),
      );
      // None was created, or creating it threw.
      expect(scene.controllers()).toHaveLength(0);
    },
  );

  it("restores the static image and still signs in when 3D rendering stops", async () => {
    const scene = fakeScene();
    const screenProps = renderScreen(scene);

    await waitForReadyScene(scene);

    const canvas = scene.createScene.mock.calls[0]![1];

    fireEvent(canvas, new Event("webglcontextlost", { cancelable: true }));

    await waitFor(() => expectStaticImage());
    expect(scene.controllers()[0]?.dispose).toHaveBeenCalledTimes(1);
    await expectSignInToComplete(screenProps);
    expect(scene.createScene).toHaveBeenCalledTimes(1);
  });

  it("keeps the same scene through typing and failed attempts", async () => {
    const scene = fakeScene();

    renderScreen({
      ...scene,
      authenticate: () =>
        Promise.reject(
          new ApiError("Unauthorized", {
            status: 401,
            url: "https://api.invalid/api/v1/auth/login",
            body: null,
          }),
        ),
    });
    await waitForReadyScene(scene);

    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Entrar" }));
    await screen.findByText("Informe seu e-mail corporativo.");
    await signIn("wrong-password");
    await screen.findByText(/E-mail ou senha incorretos\./);

    expect(scene.loadScene).toHaveBeenCalledTimes(1);
    expect(scene.createScene).toHaveBeenCalledTimes(1);
    expect(scene.controllers()[0]?.dispose).not.toHaveBeenCalled();
    expectPicture("ready");
  });

  it("keeps a single live scene under StrictMode", async () => {
    const scene = fakeScene();

    renderScreen({ ...scene, strict: true });

    await waitForReadyScene(scene);
    await settle();
    expect(scene.liveScenes()).toBe(1);
  });

  // Leaves the screen with a ready scene and comes back.
  async function leaveReadyScreen() {
    const scene = fakeScene();
    const { unmount } = renderScreen(scene);

    await waitForReadyScene(scene);

    const canvas = scene.createScene.mock.calls[0]![1];

    unmount();

    return { scene, canvas, controller: scene.controllers()[0]! };
  }

  it("keeps the scene of a screen that was left, off the page", async () => {
    const { controller, canvas } = await leaveReadyScreen();

    expect(controller.dispose).not.toHaveBeenCalled();
    expect(canvas.isConnected).toBe(false);
  });

  it.each([{ strict: false }, { strict: true }])(
    "shows the kept scene again on the return after Sair (StrictMode: $strict)",
    async ({ strict }) => {
      const { scene, canvas, controller } = await leaveReadyScreen();

      renderScreen({ ...scene, entry: "signed-out", strict });
      await waitForReadyScene(scene);

      expect(scene.createScene).toHaveBeenCalledTimes(1);
      expect(getIllustration()).toContainElement(canvas);
      expect(document.querySelectorAll("canvas")).toHaveLength(1);
      expect(controller.rewind).toHaveBeenLastCalledWith(true);
      expect(controller.dispose).not.toHaveBeenCalled();
      await waitFor(() => expect(controller.reset).toHaveBeenCalledTimes(1));
    },
  );

  it("builds a new scene, disposing the kept one, on any other arrival", async () => {
    const first = await leaveReadyScreen();
    const second = fakeScene();

    renderScreen(second);
    await waitForReadyScene(second);

    expect(first.controller.dispose).toHaveBeenCalledTimes(1);
    expect(first.controller.rewind).not.toHaveBeenCalled();
    expect(second.createScene).toHaveBeenCalledTimes(1);
  });

  it("never shows a kept scene that can no longer draw", async () => {
    const { scene, controller } = await leaveReadyScreen();

    controller.isDrawable.mockReturnValue(false);
    renderScreen({ ...scene, entry: "signed-out" });
    await waitForReadyScene(scene);

    expect(controller.dispose).toHaveBeenCalledTimes(1);
    expect(scene.createScene).toHaveBeenCalledTimes(2);
    expect(scene.liveScenes()).toBe(1);
  });

  it("keeps no scene that finishes loading after the screen is left", async () => {
    const scene = fakeScene();
    const chunk = Promise.withResolvers<{
      createScene: Scene["createScene"];
    }>();
    const loadScene = vi.fn(() => chunk.promise);
    const { unmount } = renderScreen({ loadScene });

    await waitFor(() => expect(loadScene).toHaveBeenCalled());
    unmount();
    chunk.resolve({ createScene: scene.createScene });
    await settle();

    expect(scene.liveScenes()).toBe(0);
  });
});

describe("sign-in illustration while signing in", () => {
  const rejected = () =>
    new ApiError("Unauthorized", {
      status: 401,
      url: "https://api.invalid/api/v1/auth/login",
      body: null,
    });
  const busyCalls = (scene: Scene) =>
    scene
      .controllers()[0]!
      .setBusy.mock.calls.map((call: unknown[]) => call[0]);

  it("calms the scene only while a sign-in is pending", async () => {
    const scene = fakeScene();
    const answer = Promise.withResolvers<User>();

    renderScreen({ ...scene, authenticate: () => answer.promise });
    await waitForReadyScene(scene);

    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Entrar" }));
    await screen.findByText("Informe seu e-mail corporativo.");
    expect(busyCalls(scene)).not.toContain(true);

    await signIn();
    await screen.findByRole("button", { name: "Entrando…" });
    await waitFor(() => expect(busyCalls(scene).at(-1)).toBe(true));

    await act(async () => answer.reject(rejected()));
    await screen.findByText(/E-mail ou senha incorretos\./);
    await waitFor(() => expect(busyCalls(scene).at(-1)).toBe(false));
    expect(scene.createScene).toHaveBeenCalledTimes(1);
  });

  it("calms a scene that becomes ready while a sign-in is pending", async () => {
    const scene = fakeScene();
    const chunk = Promise.withResolvers<{
      createScene: Scene["createScene"];
    }>();

    renderScreen({
      loadScene: () => chunk.promise,
      authenticate: () => new Promise<never>(() => {}),
    });
    await signIn();
    await screen.findByRole("button", { name: "Entrando…" });
    chunk.resolve({ createScene: scene.createScene });
    await waitForReadyScene(scene);

    await waitFor(() => expect(busyCalls(scene).at(-1)).toBe(true));
  });
});

// Regression coverage: signing in must never depend on the illustration.
describe("signing in without the illustration", () => {
  it("accepts the form while the 3D scene is still loading", async () => {
    const screenProps = renderScreen({ loadScene: neverLoads });

    await expectSignInToComplete(screenProps);
  });

  it.each(unavailable)("completes when $cause", async ({ arrange }) => {
    const screenProps = renderScreen(arrange());

    await expectSignInToComplete(screenProps);
  });
});
