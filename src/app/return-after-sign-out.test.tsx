import { act, fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { env } from "@/shared/lib/env/env";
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
  offerWebGL2,
  queryCover,
  renderApp,
  sceneController,
  settle,
  settleUntil,
  stubBrowser,
  submitFilledForm,
  waitForReadyScene,
} from "./testing/app-harness";
import {
  buildUser,
  endSessionOnSignOut,
  handleSession,
  handleSignOut,
  loginUrl,
  signInHeading,
  unauthorized,
} from "./testing/router-harness";

vi.mock("@/features/auth/scene/create-scene", async () => {
  const harness = await import("./testing/app-harness");

  return { createScene: harness.createScene };
});

beforeEach(stubBrowser);

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const confirmed = () => new HttpResponse(null, { status: 204 });

const querySignIn = () =>
  screen.queryByRole("heading", { name: signInHeading });

// Chooses "Sair" on an internal page, with faked time standing still from before.
async function signOutFromMenu(
  respond: () => Response = confirmed,
  { strict = false } = {},
) {
  const { session } = handleSession("ADMIN");

  endSessionOnSignOut(session, respond);

  const router = await renderApp("/usuarios", { strict });
  const button = await screen.findByRole("button", { name: "Sair" });

  freezeTime();
  fireEvent.click(button);
  await settleUntil(
    () => querySignIn() !== null,
    "the sign-in screen is shown",
  );

  return { router, session };
}

const startedConnected = () =>
  createScene.mock.calls.at(-1)?.[2]?.startsConnected === true;

// What every arrival other than "Sair" shows.
async function expectUsualIntroduction() {
  await waitForReadyScene();
  await advance(500);

  expectNoCover();
  expect(startedConnected()).toBe(false);
  expect(sceneController.reset).not.toHaveBeenCalled();
}

describe("return to sign-in after sign-out", () => {
  it.each([
    { answer: "confirms", respond: confirmed },
    { answer: "reports an ended session", respond: unauthorized },
  ])(
    "fades a light cover over 250 ms when the server $answer",
    async ({ respond }) => {
      await signOutFromMenu(respond);

      expect(queryCover(), "the cover is shown").not.toBeNull();
      await advance(FRAME);
      expectCover("plain", "fading");
      await expectFadeToLast(250);
      expect(
        screen.getByRole("textbox", { name: "E-mail corporativo" }),
      ).toHaveValue("");
      expect(screen.getByLabelText("Senha")).toHaveValue("");
    },
  );

  it("starts the scene connected and pulls it back 120 ms after it is ready", async () => {
    offerWebGL2();
    await signOutFromMenu(confirmed, { strict: true });
    await waitForReadyScene();

    expect(startedConnected()).toBe(true);
    await advance(100);
    expect(sceneController.reset).not.toHaveBeenCalled();
    await advance(25);
    expect(sceneController.reset).toHaveBeenCalledTimes(1);
  });

  it("signs in normally while the plug is pulling back", async () => {
    offerWebGL2();
    const { router, session } = await signOutFromMenu();

    await waitForReadyScene();
    await advance(200);
    expect(sceneController.reset).toHaveBeenCalledTimes(1);

    vi.useRealTimers();
    await fillSignIn();
    freezeTime();
    server.use(
      http.post(loginUrl, () => {
        session.active = true;

        return HttpResponse.json({ user: buildUser("ADMIN") });
      }),
    );
    submitFilledForm();
    await settleUntil(
      () => sceneController.connect.mock.calls.length === 1,
      "the connection starts",
    );
    await advance(430);
    await settle();

    expect(router.state.location.pathname).toBe("/usuarios");
    expect(
      screen.getByRole("heading", { name: "Usuários" }),
    ).toBeInTheDocument();
  });

  it("shows the introduction when coming back after the return was used", async () => {
    offerWebGL2();
    const { router } = await signOutFromMenu();

    await waitForReadyScene();
    await advance(1_000);
    expect(startedConnected()).toBe(true);
    sceneController.reset.mockClear();

    await act(() => router.navigate("/endereco-inexistente"));
    await act(() => router.navigate("/usuarios"));
    await settleUntil(() => querySignIn() !== null, "redirected to sign-in");

    await expectUsualIntroduction();
  });

  // Regression coverage from here on: no other arrival has a return today.
  it("shows the introduction on a direct visit or a reload", async () => {
    offerWebGL2();
    handleSession("ADMIN").session.active = false;
    await renderApp("/entrar");
    await screen.findByRole("heading", { name: signInHeading });
    freezeTime();

    await expectUsualIntroduction();
  });

  it("shows the introduction after a session that ended on navigation", async () => {
    offerWebGL2();
    const { session } = handleSession("ADMIN");

    await renderApp("/usuarios");

    const link = await screen.findByRole("link", {
      name: "Carga do histórico",
    });

    session.active = false;
    freezeTime();
    fireEvent.click(link);
    await settleUntil(() => querySignIn() !== null, "redirected to sign-in");

    await expectUsualIntroduction();
  });

  it("shows the introduction after the password creation flow", async () => {
    offerWebGL2();
    const token = "T0kenAbcdefghijklmnopqrstuvwxyz0123456789_-AB";
    const url = (path: string) => new URL(path, env.VITE_API_URL).toString();
    const { session } = handleSession("ADMIN");

    endSessionOnSignOut(session);
    server.use(
      http.post(url("api/v1/invitations/lookup"), () =>
        HttpResponse.json({
          name: "Nova Pessoa",
          email: "nova@distrilux.com.br",
          expiresAt: "2026-11-30T15:30:00Z",
        }),
      ),
      http.post(url("api/v1/invitations/accept"), confirmed),
    );
    window.history.replaceState(null, "", `/criar-senha#${token}`);
    await renderApp(`/criar-senha#${token}`);

    const actor = userEvent.setup();

    await actor.type(await screen.findByLabelText("Senha"), "senha-segura-123");
    await actor.type(
      screen.getByLabelText("Confirmar senha"),
      "senha-segura-123",
    );

    const create = screen.getByRole("button", { name: "Criar senha" });

    freezeTime();
    fireEvent.click(create);
    await settleUntil(() => querySignIn() !== null, "the sign-in screen");

    await expectUsualIntroduction();
  });

  it("shows no cover when sign-out fails", async () => {
    handleSession("ADMIN");
    const requests = handleSignOut(
      () => new HttpResponse(null, { status: 500 }),
    );

    await renderApp("/usuarios");
    fireEvent.click(await screen.findByRole("button", { name: "Sair" }));
    await screen.findByText("Não foi possível sair. Você continua conectado.");

    expect(requests).toHaveLength(1);
    expectNoCover();
  });

  it("starts unplugged, with no pull-back, with reduced motion", async () => {
    browser.prefersReducedMotion = true;
    offerWebGL2();
    await signOutFromMenu();
    await waitForReadyScene();
    await advance(1_000);

    expect(startedConnected()).toBe(false);
    expect(sceneController.reset).not.toHaveBeenCalled();
  });
});
