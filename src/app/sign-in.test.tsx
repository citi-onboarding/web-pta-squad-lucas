import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";

import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";

import {
  loginUrl,
  buildUser,
  unauthorized,
  handleIdentity,
  renderSignIn,
  submitSignIn,
  failureReasons,
  problem,
  signInHeading,
  rejectedCredentialsMessage,
} from "./testing/router-harness";

describe("sign-in", () => {
  beforeEach(() => {
    handleIdentity(unauthorized);
  });

  it("shows the sign-in content without registration, recovery or test access", async () => {
    renderSignIn();

    expect(
      await screen.findByRole("heading", { level: 1, name: signInHeading }),
    ).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "DistriLux" })).toBeInTheDocument();
    expect(
      screen.getByText("Acesse sua conta na DistriLux."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("textbox", { name: "E-mail corporativo" }),
    ).toHaveAttribute("placeholder", "nome@distrilux.com.br");

    const passwordField = screen.getByLabelText("Senha");

    expect(passwordField).toHaveAttribute("type", "password");
    expect(passwordField).toHaveAttribute("placeholder", "Sua senha");
    expect(screen.getByRole("button", { name: "Entrar" })).toBeInTheDocument();
    expect(screen.queryByRole("contentinfo")).not.toBeInTheDocument();
    expect(
      screen.queryByText(/portal de pedidos|uso interno/i),
    ).not.toBeInTheDocument();

    // "Entrar" and the password toggle are the only actions on the screen.
    expect(
      screen.getByRole("button", { name: "Mostrar senha" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("button")).toHaveLength(2);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(
      screen.queryByText(
        /cadastr|criar (uma )?conta|registr|esquece|recuperar|acesso de teste/i,
      ),
    ).not.toBeInTheDocument();
  });

  // The symbol of the wordmark is its D: typeset text would repeat it, and
  // would depend on a font. Its shapes are checked by captures.
  it("shows the brand as one wordmark, without typeset text", async () => {
    renderSignIn();

    const brand = await screen.findByRole("img", { name: "DistriLux" });

    expect(brand).toHaveProperty("textContent", "");
    expect(screen.getAllByRole("img", { name: "DistriLux" })).toHaveLength(1);
  });

  it.each([
    { role: "SELLER", title: "Clientes", path: "/clientes" },
    { role: "MANAGER", title: "Painel do comercial", path: "/painel" },
    {
      role: "FINANCE",
      title: "Fila do financeiro",
      path: "/financeiro/fila",
    },
    { role: "ADMIN", title: "Usuários", path: "/usuarios" },
  ])(
    "signs in with the cookie session and opens the $role destination",
    async ({ role, title, path }) => {
      const requests: Request[] = [];

      handleIdentity(() =>
        requests.length > 0
          ? HttpResponse.json(buildUser(role))
          : unauthorized(),
      );
      server.use(
        http.post(loginUrl, ({ request }) => {
          requests.push(request.clone());

          return HttpResponse.json({
            user: {
              id: "3f0c8a52-6d1e-4b7a-9c43-2a5e8f1b7d90",
              name: "Test User",
              email: "user@example.com",
              role,
              erpSellerName: role === "SELLER" ? "TEST SELLER" : null,
            },
          });
        }),
      );

      const router = renderSignIn();

      await submitSignIn("test-password");

      await waitFor(() => expect(requests).toHaveLength(1));

      const [request] = requests;

      await expect(request?.json()).resolves.toStrictEqual({
        email: "user@example.com",
        password: "test-password",
        client: "web",
      });
      expect(request?.credentials).toBe("include");
      expect(request?.headers.has("Authorization")).toBe(false);

      expect(
        await screen.findByRole("heading", { name: title }),
      ).toBeInTheDocument();
      expect(router.state.location.pathname).toBe(path);
    },
  );

  it("trims only the email and sends the password as entered", async () => {
    const requests: Request[] = [];

    server.use(
      http.post(loginUrl, ({ request }) => {
        requests.push(request.clone());

        return unauthorized();
      }),
    );
    renderSignIn();
    const user = userEvent.setup();

    await user.type(
      screen.getByRole("textbox", { name: "E-mail corporativo" }),
      "  User@Example.com  ",
    );
    await user.type(screen.getByLabelText("Senha"), "  Pass word  ");
    await user.click(screen.getByRole("button", { name: "Entrar" }));

    await waitFor(() => expect(requests).toHaveLength(1));
    await expect(requests[0]?.json()).resolves.toStrictEqual({
      email: "User@Example.com",
      password: "  Pass word  ",
      client: "web",
    });
  });

  it("stays signed in when an earlier anonymous identity answer arrives late", async () => {
    const lateAnswer = Promise.withResolvers<Response>();
    let isFirstIdentityRequest = true;
    const identityRequests = handleIdentity(() => {
      if (isFirstIdentityRequest) {
        isFirstIdentityRequest = false;

        return lateAnswer.promise;
      }

      return HttpResponse.json(buildUser("MANAGER"));
    });
    server.use(
      http.post(loginUrl, () =>
        HttpResponse.json({ user: buildUser("MANAGER") }),
      ),
    );
    const queryClient = createQueryClient();
    const router = renderSignIn(queryClient);

    await waitFor(() => expect(identityRequests).toHaveLength(1));
    await submitSignIn("test-password");
    expect(
      await screen.findByRole("heading", { name: "Painel do comercial" }),
    ).toBeInTheDocument();

    // Give the late answer time to reach the cache and the screen.
    await act(async () => {
      lateAnswer.resolve(unauthorized());
      await new Promise((resolve) => setTimeout(resolve, 100));
    });
    await waitFor(() => expect(queryClient.isFetching()).toBe(0));

    expect(router.state.location.pathname).toBe("/painel");
    expect(
      screen.getByRole("heading", { name: "Painel do comercial" }),
    ).toBeInTheDocument();
  });

  it("clears, marks and focuses the password when the credentials are rejected", async () => {
    server.use(http.post(loginUrl, () => unauthorized()));

    const router = renderSignIn();

    await submitSignIn("wrong-password");

    expect(
      await screen.findByText(rejectedCredentialsMessage),
    ).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent(
      rejectedCredentialsMessage,
    );

    const emailField = screen.getByRole("textbox", {
      name: "E-mail corporativo",
    });
    const passwordField = screen.getByLabelText("Senha");

    expect(passwordField).toHaveValue("");
    expect(passwordField).toHaveAttribute("aria-invalid", "true");
    expect(passwordField).toHaveAccessibleDescription(
      rejectedCredentialsMessage,
    );
    await waitFor(() => expect(passwordField).toHaveFocus());
    expect(emailField).toHaveValue("user@example.com");
    expect(emailField).not.toHaveAttribute("aria-invalid", "true");
    expect(emailField).not.toHaveAccessibleDescription();
    expect(router.state.location.pathname).toBe("/entrar");
  });

  it("does not sign in when the success response violates the contract", async () => {
    server.use(
      http.post(loginUrl, () =>
        HttpResponse.json({
          user: {
            id: "3f0c8a52-6d1e-4b7a-9c43-2a5e8f1b7d90",
            name: "Test User",
            email: "user@example.com",
            role: "UNKNOWN",
            erpSellerName: null,
          },
        }),
      ),
    );

    const queryClient = createQueryClient();
    const router = renderSignIn(queryClient);

    await submitSignIn("test-password");

    await waitFor(() =>
      expect(queryClient.getMutationCache().getAll()[0]?.state.status).toBe(
        "error",
      ),
    );
    expect(router.state.location.pathname).toBe("/entrar");
    expect(
      screen.getByRole("heading", { name: signInHeading }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Test User")).not.toBeInTheDocument();
  });

  it.each([
    {
      failure: "a 400",
      respond: () => problem(400),
      reason: failureReasons.invalid,
    },
    {
      failure: "a 429",
      respond: () => problem(429),
      reason: failureReasons.rateLimited,
    },
    {
      failure: "a 500",
      respond: () => problem(500),
      reason: failureReasons.server,
    },
    {
      failure: "a network error",
      respond: () => HttpResponse.error(),
      reason: failureReasons.connection,
    },
    {
      failure: "an invalid success body",
      respond: () => HttpResponse.json({ user: buildUser("UNKNOWN") }),
      reason: failureReasons.server,
    },
  ])(
    "explains a sign-in failure from $failure",
    async ({ respond, reason }) => {
      server.use(http.post(loginUrl, respond));
      const router = renderSignIn();

      await submitSignIn("test-password");

      await waitFor(() =>
        expect(screen.getByRole("alert")).toHaveTextContent(reason),
      );
      expect(screen.queryByText(/SERVER DETAIL/)).not.toBeInTheDocument();
      expect(screen.getByLabelText("Senha")).toHaveValue("test-password");
      expect(screen.getByLabelText("Senha")).not.toHaveAttribute(
        "aria-invalid",
        "true",
      );
      expect(
        screen.getByRole("textbox", { name: "E-mail corporativo" }),
      ).not.toHaveAttribute("aria-invalid", "true");
      expect(router.state.location.pathname).toBe("/entrar");
    },
  );
});
