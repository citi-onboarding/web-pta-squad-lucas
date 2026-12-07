import { act, fireEvent, screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { server } from "@/shared/testing/msw/server";

import {
  advance,
  browser,
  createScene,
  expectCover,
  expectFadeToLast,
  expectNoCover,
  fillSignIn,
  freezeTime,
  FRAME,
  holdDestinationIdentity,
  offerWebGL2,
  openAnonymousSignIn,
  queryCover,
  renderApp,
  settle,
  settleUntil,
  stubBrowser,
  submitFilledForm,
  waitForReadyScene,
} from "./testing/app-harness";
import {
  buildUser,
  expectNoInternalContent,
  handleIdentity,
  loginUrl,
  problem,
  signInHeading,
  unauthorized,
} from "./testing/router-harness";

vi.mock("@/features/auth/scene/create-scene", async () => {
  const harness = await import("./testing/app-harness");

  return { createScene: harness.createScene };
});

const destinationTitle = "Painel do comercial";
const queryDestination = () =>
  screen.queryByRole("heading", { name: destinationTitle });

beforeEach(stubBrowser);

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

// Signs in with no 3D rendering, so the destination is placed at once. Faked
// time stands still from before the submission.
async function placeDestination() {
  await openAnonymousSignIn();
  freezeTime();

  const identity = holdDestinationIdentity();

  submitFilledForm();
  await settleUntil(
    () => identity.requests.length > 0,
    "the destination is placed",
  );

  return identity;
}

// Signs in with the scene ready, and stops just after the acceptance.
async function acceptWithReadyScene() {
  offerWebGL2();
  const router = await openAnonymousSignIn();
  freezeTime();
  await waitForReadyScene();

  const identity = holdDestinationIdentity();

  submitFilledForm();
  await settleUntil(
    () => createScene.mock.results.length > 0 && hasConnected(),
    "the connection starts",
  );

  return { router, identity };
}

const hasConnected = () =>
  (createScene.mock.results.at(-1)!.value.connect as ReturnType<typeof vi.fn>)
    .mock.calls.length > 0;

describe("destination revealed after identity confirmation", () => {
  it("covers the destination until a prompt answer, then fades for 330 ms", async () => {
    const identity = await placeDestination();

    expectCover("plain", "covering");
    expectNoInternalContent();

    identity.confirm();
    await settle();
    await advance(FRAME);

    expect(queryDestination()).toBeInTheDocument();
    expectCover("plain", "fading");
    await expectFadeToLast(330);
    expect(queryDestination()).toBeInTheDocument();
  });

  it("removes the entrance highlight one second after the first frame", async () => {
    const identity = await placeDestination();
    identity.confirm();
    await settle();
    const frame = screen
      .getByRole("navigation", { name: "Menu principal" })
      .closest(".shell");

    expect(frame).toHaveAttribute("data-energize", "true");
    await advance(999);
    expect(frame).toHaveAttribute("data-energize", "true");
    await advance(1);
    expect(frame).not.toHaveAttribute("data-energize");
  });

  it("keeps the cover through a 600 ms identity check", async () => {
    const identity = await placeDestination();

    await advance(600);
    expectCover("plain", "covering");
    expectNoInternalContent();

    identity.confirm();
    await settle();
    await advance(FRAME);

    expectCover("plain", "fading");
    expect(queryDestination()).toBeInTheDocument();
  });

  it("fades after 1,000 ms without an answer, over an empty page", async () => {
    const identity = await placeDestination();

    await advance(1_000 - FRAME);
    expectCover("plain", "covering");
    await advance(2 * FRAME);
    expectCover("plain", "fading");
    await advance(330 + 2 * FRAME);

    expectNoCover();
    expectNoInternalContent();
    expect(document.body).toHaveTextContent(/^$/);
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();

    identity.confirm();
    await settle();

    expect(queryDestination()).toBeInTheDocument();
  });

  it.each([
    {
      answer: "a server error",
      respond: () => problem(500),
      shown: () =>
        screen.queryByRole("heading", { name: "Não foi possível conectar" }),
    },
    {
      answer: "unauthorized",
      respond: unauthorized,
      shown: () => screen.queryByRole("heading", { name: signInHeading }),
    },
  ])(
    "fades over the outcome when the check answers $answer",
    async ({ respond, shown }) => {
      const identity = await placeDestination();

      expectCover("plain", "covering");
      identity.respond(respond());
      await settle();
      await advance(FRAME);

      expect(shown()).toBeInTheDocument();
      expectNoInternalContent();
      expectCover("plain", "fading");
      await expectFadeToLast(330);
    },
  );

  it("fades for 400 ms, without a flash, with reduced motion", async () => {
    browser.prefersReducedMotion = true;
    const identity = await placeDestination();

    expectCover("plain", "covering");
    identity.confirm();
    await settle();
    await advance(FRAME);

    expectCover("plain", "fading");
    await expectFadeToLast(400);
  });

  it("flashes from 350 ms and places the destination under it at 420 ms", async () => {
    const { identity } = await acceptWithReadyScene();

    await advance(340);
    expectNoCover();
    await advance(15);
    expectCover("flash", "covering");
    expect(identity.requests).toHaveLength(0);

    await advance(75);
    await settleUntil(
      () => identity.requests.length > 0,
      "the destination is placed",
    );
    expectCover("flash", "covering");
    expectNoInternalContent();

    identity.confirm();
    await settle();
    await advance(FRAME);

    expectCover("flash", "fading");
    await expectFadeToLast(330);
    expect(queryDestination()).toBeInTheDocument();
  });

  it("uses the plain cover when the scene is lost before the contact", async () => {
    const { identity } = await acceptWithReadyScene();

    await advance(100);
    act(() => {
      fireEvent(
        document.querySelector(".stage canvas")!,
        new Event("webglcontextlost"),
      );
    });
    await advance(270);
    expectNoCover();
    await advance(60);
    await settleUntil(
      () => identity.requests.length > 0,
      "the destination is placed",
    );

    expectCover("plain", "covering");
  });

  it("releases a cover that never received a reveal 1,000 ms after it appeared", async () => {
    const { router } = await acceptWithReadyScene();

    await advance(355);
    expectCover("flash", "covering");
    await act(() => router.navigate("/endereco-inexistente"));

    await advance(900);
    expectCover("flash", "covering");
    await advance(100 + 2 * FRAME);
    expectCover("flash", "fading");
    await advance(330 + 2 * FRAME);
    expectNoCover();
  });

  // Regression coverage: the identity is already written at the reveal.
  it("stays signed in when an anonymous answer arrives during the sequence", async () => {
    offerWebGL2();
    const lateAnswer = Promise.withResolvers<Response>();
    const early = handleIdentity(() => lateAnswer.promise);
    const router = await renderApp("/entrar");

    await fillSignIn();
    freezeTime();
    await waitForReadyScene();
    expect(early).toHaveLength(1);
    handleIdentity(() => HttpResponse.json(buildUser("MANAGER")));
    server.use(
      http.post(loginUrl, () =>
        HttpResponse.json({ user: buildUser("MANAGER") }),
      ),
    );

    submitFilledForm();
    await settleUntil(hasConnected, "the connection starts");
    await advance(100);
    lateAnswer.resolve(unauthorized());
    await settle();
    await advance(400);
    await settle();
    await advance(FRAME);

    expect(router.state.location.pathname).toBe("/painel");
    expect(queryDestination()).toBeInTheDocument();
    expect(queryCover()?.getAttribute("data-state")).not.toBe("covering");
  });
});
