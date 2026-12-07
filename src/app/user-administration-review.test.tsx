import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";

import { server } from "@/shared/testing/msw/server";

import {
  expectSignedOut,
  renderAt,
  unauthorized,
} from "./testing/router-harness";
import {
  erpSellerNamesUrl,
  expectedLink,
  expiredAdmin,
  fakeClipboard,
  handleUserApi,
  invitationsUrl,
  invitedFinance,
  messages,
  openRegistrationDialog,
  seller,
  signInAsAdmin,
  token,
  usersUrl,
} from "./testing/user-administration-harness";

const serverReason =
  "O servidor não conseguiu responder corretamente. Tente novamente em instantes.";
const erpField = "Vendedor no ERP";

function deferred() {
  let release: () => void = () => undefined;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });

  return { gate, release };
}

async function fillManager(
  user: ReturnType<typeof userEvent.setup>,
  dialog: HTMLElement,
) {
  await user.type(
    within(dialog).getByLabelText("Nome completo"),
    "Nova Pessoa",
  );
  await user.type(
    within(dialog).getByLabelText("E-mail"),
    "nova@distrilux.com.br",
  );
  await user.selectOptions(
    within(dialog).getByLabelText("Perfil de acesso"),
    "Gerente",
  );
}

async function openRenewal() {
  const user = userEvent.setup();
  const row = await screen.findByRole("row", { name: /Fabiana Costa/ });

  await user.click(
    within(row).getByRole("button", { name: "Gerar novo link" }),
  );

  return { user, dialog: await screen.findByRole("dialog") };
}

describe("Ended session on the user page", () => {
  // The identity check succeeds until a request finds the session ended.
  function endSession(session: { active: boolean }) {
    return () => {
      session.active = false;

      return unauthorized();
    };
  }

  async function expectSignInWithoutInternalContent(
    router: ReturnType<typeof renderAt>,
  ) {
    await expectSignedOut(router);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.queryByText(seller.email)).not.toBeInTheDocument();
    expect(screen.queryByText(invitedFinance.email)).not.toBeInTheDocument();
  }

  it("shows the sign-in screen when listing users answers unauthorized", async () => {
    const { session, identityRequests } = signInAsAdmin();

    handleUserApi([seller]);
    server.use(http.get(usersUrl, endSession(session)));

    const router = renderAt("/usuarios");

    await expectSignInWithoutInternalContent(router);
    expect(identityRequests.length).toBeGreaterThan(1);
  });

  it("shows the sign-in screen when listing ERP seller names answers unauthorized", async () => {
    const { session } = signInAsAdmin();

    handleUserApi([seller]);
    server.use(http.get(erpSellerNamesUrl, endSession(session)));

    const router = renderAt("/usuarios");

    await openRegistrationDialog();

    await expectSignInWithoutInternalContent(router);
  });

  it("shows the sign-in screen when a registration answers unauthorized", async () => {
    const { session } = signInAsAdmin();

    handleUserApi([seller]);
    server.use(http.post(usersUrl, endSession(session)));

    const router = renderAt("/usuarios");
    const { user, dialog } = await openRegistrationDialog();

    await fillManager(user, dialog);
    await user.click(
      within(dialog).getByRole("button", { name: "Cadastrar usuário" }),
    );

    await expectSignInWithoutInternalContent(router);
  });

  it("shows the sign-in screen when a new invitation answers unauthorized", async () => {
    const { session } = signInAsAdmin();

    handleUserApi([invitedFinance]);
    server.use(
      http.post(invitationsUrl(invitedFinance.id), endSession(session)),
    );

    const router = renderAt("/usuarios");
    const { user, dialog } = await openRenewal();

    await user.click(
      within(dialog).getByRole("button", { name: "Gerar novo link" }),
    );

    await expectSignInWithoutInternalContent(router);
  });
});

describe("Pending submission cannot be abandoned", () => {
  async function startRegistration() {
    signInAsAdmin();
    handleUserApi([seller]);

    const { gate, release } = deferred();

    server.use(
      http.post(usersUrl, async () => {
        await gate;

        return HttpResponse.json(
          {
            user: {
              ...invitedFinance,
              name: "Nova Pessoa",
              email: "nova@distrilux.com.br",
              role: "MANAGER",
            },
            invitation: { token, expiresAt: "2026-11-30T15:30:00Z" },
          },
          { status: 201 },
        );
      }),
    );
    renderAt("/usuarios");

    const { user, dialog } = await openRegistrationDialog();

    await fillManager(user, dialog);
    await user.click(
      within(dialog).getByRole("button", { name: "Cadastrar usuário" }),
    );
    await within(dialog).findByRole("button", { name: "Cadastrando…" });

    return { user, dialog, release };
  }

  async function startNewInvitation() {
    signInAsAdmin();
    handleUserApi([invitedFinance]);

    const { gate, release } = deferred();
    let requested = false;

    server.use(
      http.post(invitationsUrl(invitedFinance.id), async () => {
        requested = true;
        await gate;

        return HttpResponse.json(
          { token, expiresAt: "2026-11-30T15:30:00Z" },
          { status: 201 },
        );
      }),
    );
    renderAt("/usuarios");

    const { user, dialog } = await openRenewal();

    await user.click(
      within(dialog).getByRole("button", { name: "Gerar novo link" }),
    );
    await waitFor(() => expect(requested).toBe(true));

    return { user, dialog, release };
  }

  const submissions = [
    { submission: "registration", start: startRegistration },
    { submission: "a new invitation", start: startNewInvitation },
  ];

  it.each(submissions)(
    "disables Cancel during $submission and then shows the link",
    async ({ start }) => {
      const { user, dialog, release } = await start();
      const cancel = within(dialog).getByRole("button", { name: "Cancelar" });

      expect(cancel).toBeDisabled();

      await user.click(cancel);

      expect(dialog).toBeInTheDocument();

      release();

      expect(
        await screen.findByDisplayValue(expectedLink()),
      ).toBeInTheDocument();
    },
  );

  // jsdom has no native Escape handling for dialogs, so this covers the dialog
  // `cancel` event. The real key is covered by Playwright.
  it.each(submissions)(
    "keeps the dialog open on its cancel event during $submission and then shows the link",
    async ({ start }) => {
      const { dialog, release } = await start();
      const cancelEvent = new Event("cancel", { cancelable: true });

      fireEvent(dialog, cancelEvent);

      expect(cancelEvent.defaultPrevented).toBe(true);
      expect(dialog).toBeInTheDocument();

      release();

      expect(
        await screen.findByDisplayValue(expectedLink()),
      ).toBeInTheDocument();
    },
  );
});

describe("ERP seller names loading and failure", () => {
  it("disables the field and the button while the names load", async () => {
    signInAsAdmin();
    handleUserApi([seller]);

    const { gate, release } = deferred();

    server.use(
      http.get(erpSellerNamesUrl, async () => {
        await gate;

        return HttpResponse.json(["Ana Souza"]);
      }),
    );
    renderAt("/usuarios");

    const { user, dialog } = await openRegistrationDialog();
    await user.selectOptions(
      within(dialog).getByLabelText("Perfil de acesso"),
      "Vendedor",
    );

    const field = within(dialog).getByLabelText(erpField);
    expect(field).toBeDisabled();
    expect(within(dialog).getByText("Carregando vendedores…")).toBeVisible();
    expect(
      within(dialog).getByRole("button", { name: "Cadastrar usuário" }),
    ).toHaveAttribute("aria-disabled", "true");

    release();

    await waitFor(() => expect(field).toBeEnabled());
    expect(
      within(field).getByRole("option", { name: "Ana Souza" }),
    ).toBeInTheDocument();
    expect(
      within(dialog).queryByText("Carregando vendedores…"),
    ).not.toBeInTheDocument();
  });

  it("shows the failure with its reason, blocks the seller and recovers on retry", async () => {
    signInAsAdmin();

    const api = handleUserApi([seller]);
    let failing = true;

    server.use(
      http.get(erpSellerNamesUrl, () =>
        failing
          ? HttpResponse.json({ title: "x", status: 500 }, { status: 500 })
          : HttpResponse.json(["Ana Souza"]),
      ),
    );
    renderAt("/usuarios");

    const { user, dialog } = await openRegistrationDialog();

    await user.type(
      within(dialog).getByLabelText("Nome completo"),
      "Ana Souza",
    );
    await user.type(
      within(dialog).getByLabelText("E-mail"),
      "ana.nova@distrilux.com.br",
    );
    await user.selectOptions(
      within(dialog).getByLabelText("Perfil de acesso"),
      "Vendedor",
    );

    expect(
      await within(dialog).findByText(
        "Não foi possível carregar os vendedores do ERP.",
      ),
    ).toBeVisible();
    expect(within(dialog).getByText(serverReason)).toBeVisible();

    await user.click(
      within(dialog).getByRole("button", { name: "Cadastrar usuário" }),
    );

    expect(api.registrations).toEqual([]);

    failing = false;
    await user.click(
      within(dialog).getByRole("button", { name: "Tentar novamente" }),
    );

    expect(
      await within(dialog).findByRole("option", { name: "Ana Souza" }),
    ).toBeInTheDocument();
    expect(
      within(dialog).queryByText(
        "Não foi possível carregar os vendedores do ERP.",
      ),
    ).not.toBeInTheDocument();
  });
});

afterEach(() => {
  vi.useRealTimers();
});

const submitLabel = { name: "Cadastrar usuário" };

describe("Registration field validation", () => {
  async function openEmpty(users = [seller]) {
    signInAsAdmin();
    const api = handleUserApi(users);

    renderAt("/usuarios");

    return { api, ...(await openRegistrationDialog()) };
  }

  it("shows the messages next to the fields, marks them invalid and sends nothing", async () => {
    const { api, user, dialog } = await openEmpty();

    await user.click(within(dialog).getByRole("button", submitLabel));

    const name = within(dialog).getByLabelText("Nome completo");
    const email = within(dialog).getByLabelText("E-mail");
    const role = within(dialog).getByLabelText("Perfil de acesso");
    expect(within(dialog).getByText("Informe o nome completo.")).toBeVisible();
    expect(within(dialog).getByText("Informe o e-mail.")).toBeVisible();
    expect(
      within(dialog).getByText("Escolha o perfil de acesso."),
    ).toBeVisible();
    expect(name).toHaveAttribute("aria-invalid", "true");
    expect(email).toHaveAttribute("aria-invalid", "true");
    expect(role).toHaveAttribute("aria-invalid", "true");
    expect(name).toHaveAccessibleDescription("Informe o nome completo.");
    expect(email).toHaveAccessibleDescription("Informe o e-mail.");
    expect(role).toHaveAccessibleDescription("Escolha o perfil de acesso.");
    expect(name).toHaveFocus();
    expect(api.registrations).toEqual([]);
  });

  it("asks for a valid e-mail and focuses the name field when the name is empty and the e-mail is maria@", async () => {
    const { api, user, dialog } = await openEmpty();

    await user.type(within(dialog).getByLabelText("E-mail"), "maria@");
    await user.selectOptions(
      within(dialog).getByLabelText("Perfil de acesso"),
      "Gerente",
    );
    await user.click(within(dialog).getByRole("button", submitLabel));

    expect(within(dialog).getByText("Informe o nome completo.")).toBeVisible();
    expect(within(dialog).getByText("Informe um e-mail válido.")).toBeVisible();
    expect(within(dialog).getByLabelText("E-mail")).toHaveAccessibleDescription(
      "Informe um e-mail válido.",
    );
    expect(within(dialog).getByLabelText("Nome completo")).toHaveFocus();
    expect(api.registrations).toEqual([]);
  });

  it("focuses the first invalid field when it is not the name", async () => {
    const { user, dialog } = await openEmpty();

    await user.type(within(dialog).getByLabelText("Nome completo"), "Maria");
    await user.click(within(dialog).getByRole("button", submitLabel));

    expect(within(dialog).getByLabelText("E-mail")).toHaveFocus();
  });

  it("removes a message and its mark when its field is changed", async () => {
    const { user, dialog } = await openEmpty();

    await user.click(within(dialog).getByRole("button", submitLabel));
    const name = within(dialog).getByLabelText("Nome completo");
    expect(within(dialog).getByText("Informe o nome completo.")).toBeVisible();

    await user.type(name, "M");

    expect(
      within(dialog).queryByText("Informe o nome completo."),
    ).not.toBeInTheDocument();
    expect(name).toHaveAttribute("aria-invalid", "false");
    expect(name).not.toHaveAttribute("aria-describedby");
    expect(within(dialog).getByText("Informe o e-mail.")).toBeVisible();

    await user.selectOptions(
      within(dialog).getByLabelText("Perfil de acesso"),
      "Gerente",
    );

    expect(
      within(dialog).queryByText("Escolha o perfil de acesso."),
    ).not.toBeInTheDocument();
  });

  it("asks for the ERP seller of a seller, focuses that field and explains the link", async () => {
    const { api, user, dialog } = await openEmpty();

    await user.type(
      within(dialog).getByLabelText("Nome completo"),
      "Bruno Lima",
    );
    await user.type(
      within(dialog).getByLabelText("E-mail"),
      "bruno@distrilux.com.br",
    );
    await user.selectOptions(
      within(dialog).getByLabelText("Perfil de acesso"),
      "Vendedor",
    );
    const erp = within(dialog).getByLabelText(erpField);
    await waitFor(() => expect(erp).toBeEnabled());
    expect(erp).toHaveAccessibleDescription(
      "O vínculo define a carteira de clientes que a pessoa poderá acessar.",
    );

    await user.click(within(dialog).getByRole("button", submitLabel));

    expect(
      within(dialog).getByText("Escolha o vendedor no ERP."),
    ).toBeVisible();
    expect(erp).toHaveAttribute("aria-invalid", "true");
    expect(erp).toHaveAccessibleDescription("Escolha o vendedor no ERP.");
    expect(erp).toHaveFocus();
    expect(api.registrations).toEqual([]);

    await user.selectOptions(erp, "Bruno Lima");

    expect(
      within(dialog).queryByText("Escolha o vendedor no ERP."),
    ).not.toBeInTheDocument();
  });

  it("does not show the ERP seller help for another profile", async () => {
    const { user, dialog } = await openEmpty();

    await user.selectOptions(
      within(dialog).getByLabelText("Perfil de acesso"),
      "Gerente",
    );

    expect(
      within(dialog).queryByText(/O vínculo define a carteira/),
    ).not.toBeInTheDocument();
  });
});

describe("Invitation link dialogs", () => {
  async function register() {
    signInAsAdmin();
    handleUserApi([seller]);
    renderAt("/usuarios");

    const { user, dialog } = await openRegistrationDialog();

    await fillManager(user, dialog);
    fakeClipboard(() => Promise.resolve());
    await user.click(within(dialog).getByRole("button", submitLabel));

    return {
      user,
      link: await screen.findByRole("dialog", { name: "Usuário cadastrado" }),
    };
  }

  it("announces the registration, names the link field and selects it on focus", async () => {
    const { link } = await register();

    expect(
      within(link)
        .getByText("Cadastro de Nova Pessoa concluído.")
        .closest("[role=status]"),
    ).not.toBeNull();
    expect(
      within(link).getByText(
        "Entregue este link a Nova Pessoa para criar a senha. Nenhum e-mail foi enviado.",
      ),
    ).toBeVisible();
    expect(
      within(link).getByText(
        /Vale até 30\/11\/2026 12:30 e só pode ser usado uma vez\. Por segurança, ele não será mostrado de novo\./,
      ),
    ).toBeVisible();
    const field =
      within(link).getByLabelText<HTMLInputElement>("Link de convite");
    expect(field).toHaveValue(expectedLink());

    field.focus();

    expect(field.selectionStart).toBe(0);
    expect(field.selectionEnd).toBe(expectedLink().length);
  });

  it("announces the new link and the end of the previous one", async () => {
    signInAsAdmin();
    handleUserApi([invitedFinance]);
    renderAt("/usuarios");
    const { user, dialog } = await openRenewal();

    await user.click(
      within(dialog).getByRole("button", { name: "Gerar novo link" }),
    );

    const link = await screen.findByRole("dialog", {
      name: "Novo link gerado",
    });
    expect(
      within(link)
        .getByText(
          "Novo link gerado para Fabiana Costa. O link anterior deixou de funcionar.",
        )
        .closest("[role=status]"),
    ).not.toBeNull();
    expect(
      within(link).getByText(
        "Entregue este link a Fabiana Costa para criar a senha. Nenhum e-mail foi enviado.",
      ),
    ).toBeVisible();
    expect(within(link).getByLabelText("Link de convite")).toHaveValue(
      expectedLink(),
    );
  });

  it("turns the copy button into Link copiado for a moment and then back", async () => {
    const { link } = await register();
    const write = fakeClipboard(() => Promise.resolve());
    vi.useFakeTimers({ shouldAdvanceTime: false });

    await act(async () => {
      fireEvent.click(
        within(link).getByRole("button", { name: "Copiar link de acesso" }),
      );
    });

    expect(write).toHaveBeenCalledExactlyOnceWith(expectedLink());
    expect(
      within(link).getByRole("button", { name: messages.copied }),
    ).toBeVisible();

    await act(async () => {
      vi.advanceTimersByTime(2_499);
    });
    expect(
      within(link).getByRole("button", { name: messages.copied }),
    ).toBeVisible();

    await act(async () => {
      vi.advanceTimersByTime(1);
    });
    expect(
      within(link).getByRole("button", { name: "Copiar link de acesso" }),
    ).toBeVisible();
    expect(
      within(link).queryByRole("button", { name: messages.copied }),
    ).not.toBeInTheDocument();
  });

  it("reads Gerando… and disables the confirmation while the new link is generated", async () => {
    signInAsAdmin();
    handleUserApi([invitedFinance]);
    const { gate, release } = deferred();
    server.use(
      http.post(invitationsUrl(invitedFinance.id), async () => {
        await gate;

        return HttpResponse.json(
          { token, expiresAt: "2026-11-30T15:30:00Z" },
          { status: 201 },
        );
      }),
    );
    renderAt("/usuarios");
    const { user, dialog } = await openRenewal();

    await user.click(
      within(dialog).getByRole("button", { name: "Gerar novo link" }),
    );

    expect(
      await within(dialog).findByRole("button", { name: "Gerando…" }),
    ).toBeDisabled();
    expect(
      within(dialog).queryByRole("button", { name: "Gerar novo link" }),
    ).not.toBeInTheDocument();

    release();
    expect(await screen.findByDisplayValue(expectedLink())).toBeVisible();
  });
});

describe("Focus returns when a dialog closes", () => {
  function cancelEvent(dialog: HTMLElement) {
    const event = new Event("cancel", { cancelable: true });

    fireEvent(dialog, event);

    return event;
  }

  async function openRegistrationByKeyboard() {
    signInAsAdmin();
    const api = handleUserApi([seller]);

    renderAt("/usuarios");
    const opener = await screen.findByRole("button", submitLabel);
    const user = userEvent.setup();

    opener.focus();
    await user.keyboard("{Enter}");

    return {
      api,
      opener,
      user,
      dialog: await screen.findByRole("dialog", { name: "Cadastrar usuário" }),
    };
  }

  it("returns the focus to Cadastrar usuário after Cancelar", async () => {
    const { opener, user, dialog } = await openRegistrationByKeyboard();

    await user.click(within(dialog).getByRole("button", { name: "Cancelar" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });

  // jsdom has no native Escape handling for dialogs, so the dialog `cancel`
  // event stands for the key.
  it("returns the focus to Cadastrar usuário after Escape", async () => {
    const { api, opener, dialog } = await openRegistrationByKeyboard();

    cancelEvent(dialog);

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(opener).toHaveFocus();
    expect(api.registrations).toEqual([]);
  });

  async function openRenewalByKeyboard() {
    signInAsAdmin();
    const api = handleUserApi([invitedFinance, expiredAdmin]);

    renderAt("/usuarios");
    const row = await screen.findByRole("row", { name: /Fabiana Costa/ });
    const opener = within(row).getByRole("button", { name: "Gerar novo link" });
    const user = userEvent.setup();

    opener.focus();
    await user.keyboard("{Enter}");

    return {
      api,
      opener,
      user,
      dialog: await screen.findByRole("dialog", { name: "Gerar novo link" }),
    };
  }

  it("returns the focus to the row's Gerar novo link after Cancelar", async () => {
    const { api, opener, user, dialog } = await openRenewalByKeyboard();

    await user.click(within(dialog).getByRole("button", { name: "Cancelar" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
    expect(api.invitationRequests).toEqual([]);
  });

  it("returns the focus to the row's Gerar novo link after Escape, without a request", async () => {
    const { api, opener, dialog } = await openRenewalByKeyboard();

    cancelEvent(dialog);

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(opener).toHaveFocus();
    expect(api.invitationRequests).toEqual([]);
  });
});
