import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http } from "msw";
import { beforeEach, describe, expect, it } from "vitest";

import { server } from "@/shared/testing/msw/server";

import {
  expectNoAlertText,
  failureReasons,
  handleIdentity,
  loginUrl,
  problem,
  rejectedCredentialsMessage,
  renderSignIn,
  unauthorized,
} from "./testing/router-harness";

const messages = {
  emptyEmail: "Informe seu e-mail corporativo.",
  malformedEmail: "Digite um e-mail válido, como nome@distrilux.com.br.",
  emptyPassword: "Informe sua senha.",
};

const capsLockHint = "Caps Lock ativado";

function handleLogin(respond: () => Response | Promise<Response>) {
  const requests: Request[] = [];

  server.use(
    http.post(loginUrl, ({ request }) => {
      requests.push(request.clone());

      return respond();
    }),
  );

  return requests;
}

function holdLogin() {
  const answer = Promise.withResolvers<Response>();

  return handleLogin(() => answer.promise);
}

function getFields() {
  return {
    email: screen.getByRole("textbox", { name: "E-mail corporativo" }),
    password: screen.getByLabelText("Senha"),
    submit: screen.getByRole("button", { name: "Entrar" }),
  };
}

async function fillAndSubmit(email: string, password: string) {
  const user = userEvent.setup();
  const fields = getFields();

  if (email) await user.type(fields.email, email);
  if (password) await user.type(fields.password, password);
  await user.click(fields.submit);

  return { user, ...fields };
}

async function expectAlert(message: string) {
  await waitFor(() =>
    expect(screen.getByRole("alert")).toHaveTextContent(message),
  );
}

// Long enough for a request that should not exist to reach the server.
function settle() {
  return act(() => new Promise((resolve) => setTimeout(resolve, 100)));
}

// A hidden message must leave the accessibility tree, not only fade out.
async function expectMessageGone(message: string) {
  await waitFor(() =>
    expect(screen.queryByText(message)).not.toBeInTheDocument(),
  );
  expectNoAlertText();
}

beforeEach(() => {
  handleIdentity(unauthorized);
});

describe("password visibility", () => {
  it("shows and hides the password without submitting", async () => {
    const requests = handleLogin(unauthorized);
    renderSignIn();
    const user = userEvent.setup();
    const password = screen.getByLabelText("Senha");

    await user.type(password, "test-password");

    const show = screen.getByRole("button", { name: "Mostrar senha" });

    expect(show).toHaveAttribute("aria-pressed", "false");
    await user.click(show);

    const hide = screen.getByRole("button", { name: "Ocultar senha" });

    expect(hide).toHaveAttribute("aria-pressed", "true");
    expect(password).toHaveAttribute("type", "text");
    expect(password).toHaveValue("test-password");

    await user.click(hide);

    expect(
      screen.getByRole("button", { name: "Mostrar senha" }),
    ).toHaveAttribute("aria-pressed", "false");
    expect(password).toHaveAttribute("type", "password");
    expect(password).toHaveValue("test-password");

    await settle();
    expect(requests).toHaveLength(0);
  });
});

describe("Caps Lock hint", () => {
  it("follows the Caps Lock state while the password has focus", () => {
    renderSignIn();
    const password = screen.getByLabelText("Senha");

    act(() => password.focus());
    expect(screen.queryByText(capsLockHint)).not.toBeInTheDocument();

    fireEvent.keyDown(password, { key: "A", modifierCapsLock: true });
    expect(screen.getByText(capsLockHint)).toBeInTheDocument();

    fireEvent.keyUp(password, { key: "CapsLock", modifierCapsLock: false });
    expect(screen.queryByText(capsLockHint)).not.toBeInTheDocument();
  });

  it("disappears when the password loses focus", () => {
    renderSignIn();
    const { email, password } = getFields();

    act(() => password.focus());
    fireEvent.keyDown(password, { key: "A", modifierCapsLock: true });
    expect(screen.getByText(capsLockHint)).toBeInTheDocument();

    act(() => email.focus());
    expect(screen.queryByText(capsLockHint)).not.toBeInTheDocument();

    fireEvent.keyDown(email, { key: "A", modifierCapsLock: true });
    expect(screen.queryByText(capsLockHint)).not.toBeInTheDocument();
  });
});

describe("field validation", () => {
  it.each([
    {
      fields: "both fields empty",
      email: "",
      password: "",
      message: messages.emptyEmail,
      invalid: "email",
    },
    {
      fields: "an empty email",
      email: "",
      password: "test-password",
      message: messages.emptyEmail,
      invalid: "email",
    },
    {
      fields: "an email of only spaces",
      email: "   ",
      password: "test-password",
      message: messages.emptyEmail,
      invalid: "email",
    },
    {
      fields: "an email without a top-level domain",
      email: "nome@distrilux",
      password: "test-password",
      message: messages.malformedEmail,
      invalid: "email",
    },
    {
      fields: "a malformed email and an empty password",
      email: "nome@distrilux",
      password: "",
      message: messages.malformedEmail,
      invalid: "email",
    },
    {
      fields: "an email with an inner space",
      email: "no me@distrilux.com.br",
      password: "test-password",
      message: messages.malformedEmail,
      invalid: "email",
    },
    {
      fields: "an email with two at signs",
      email: "nome@@distrilux.com.br",
      password: "test-password",
      message: messages.malformedEmail,
      invalid: "email",
    },
    {
      fields: "an empty password",
      email: "user@example.com",
      password: "",
      message: messages.emptyPassword,
      invalid: "password",
    },
  ] as const)(
    "explains $fields, marks and focuses that field and sends nothing",
    async ({ email, password, message, invalid }) => {
      const requests = handleLogin(unauthorized);
      renderSignIn();

      const form = await fillAndSubmit(email, password);

      await expectAlert(message);

      for (const other of Object.values(messages)) {
        if (other !== message) {
          expect(screen.queryByText(other)).not.toBeInTheDocument();
        }
      }

      const failing = form[invalid];
      const passing = form[invalid === "email" ? "password" : "email"];

      expect(failing).toHaveAttribute("aria-invalid", "true");
      expect(failing).toHaveAccessibleDescription(message);
      await waitFor(() => expect(failing).toHaveFocus());
      expect(passing).not.toHaveAttribute("aria-invalid", "true");
      expect(passing).not.toHaveAccessibleDescription();
      // Without this the browser would show its own validation bubble.
      expect(failing.closest("form")).toHaveProperty("noValidate", true);
      expect(form.submit).toBeEnabled();

      await settle();
      expect(requests).toHaveLength(0);
    },
  );

  it.each([
    {
      field: "email",
      email: "",
      password: "test-password",
      message: messages.emptyEmail,
    },
    {
      field: "password",
      email: "user@example.com",
      password: "",
      message: messages.emptyPassword,
    },
  ] as const)(
    "clears the mark and the message when the invalid $field is edited",
    async ({ field, email, password, message }) => {
      renderSignIn();
      const form = await fillAndSubmit(email, password);

      await expectAlert(message);
      await form.user.type(form[field], "a");

      expect(form[field]).not.toHaveAttribute("aria-invalid", "true");
      expect(form[field]).not.toHaveAccessibleDescription();
      await expectMessageGone(message);
    },
  );

  it("clears the rejected credentials mark and message on editing", async () => {
    handleLogin(unauthorized);
    renderSignIn();
    const form = await fillAndSubmit("user@example.com", "wrong-password");

    await expectAlert(rejectedCredentialsMessage);
    await form.user.type(form.password, "a");

    expect(form.password).not.toHaveAttribute("aria-invalid", "true");
    expect(form.password).not.toHaveAccessibleDescription();
    await expectMessageGone(rejectedCredentialsMessage);
  });

  it("replaces an edited server failure with only the validation message", async () => {
    const requests = handleLogin(() => problem(500));
    renderSignIn();
    const form = await fillAndSubmit("user@example.com", "test-password");

    await expectAlert(failureReasons.server);
    await form.user.clear(form.password);
    await expectMessageGone(failureReasons.server);
    await form.user.click(form.submit);

    await expectAlert(messages.emptyPassword);
    expect(screen.queryByText(failureReasons.server)).not.toBeInTheDocument();
    await settle();
    expect(requests).toHaveLength(1);
  });
});

describe("pending sign-in", () => {
  it("disables the button while it reads Entrando…", async () => {
    holdLogin();
    renderSignIn();

    const { submit } = await fillAndSubmit("user@example.com", "test-password");

    await waitFor(() => expect(submit).toHaveAccessibleName("Entrando…"));
    expect(submit).toBeDisabled();
    expectNoAlertText();
  });

  it.each([
    {
      failure: "a server failure",
      respond: () => problem(500),
      message: failureReasons.server,
    },
    {
      failure: "rejected credentials",
      respond: unauthorized,
      message: rejectedCredentialsMessage,
    },
  ])(
    "hides the message of $failure during the next attempt",
    async ({ respond, message }) => {
      handleLogin(respond);
      renderSignIn();
      const form = await fillAndSubmit("user@example.com", "test-password");

      await expectAlert(message);
      holdLogin();
      // Submitting without editing proves that pending alone hides the message.
      if (message === rejectedCredentialsMessage) {
        await form.user.type(form.password, "test-password");
      }
      await form.user.click(form.submit);

      await waitFor(() =>
        expect(form.submit).toHaveAccessibleName("Entrando…"),
      );
      expect(form.submit).toBeDisabled();
      await expectMessageGone(message);
    },
  );

  it("sends one request for two Enter presses and a click", async () => {
    const requests = holdLogin();
    renderSignIn();
    const user = userEvent.setup();
    const { email, password, submit } = getFields();

    await user.type(email, "user@example.com");
    await user.type(password, "test-password");
    await user.keyboard("{Enter}{Enter}");
    await user.click(submit);

    await waitFor(() => expect(requests.length).toBeGreaterThan(0));
    await settle();
    expect(requests).toHaveLength(1);
  });
});
