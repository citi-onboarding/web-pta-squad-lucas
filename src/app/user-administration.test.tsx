import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";

import { failureReasons, renderAt } from "./testing/router-harness";
import {
  conflict,
  expectedLink,
  expiredAdmin,
  fakeClipboard,
  handleUserApi,
  invitationsUrl,
  invitedFinance,
  manager,
  messages,
  openRegistrationDialog,
  seller,
  signInAsAdmin,
  token,
  usersUrl,
} from "./testing/user-administration-harness";

const serverReason =
  "O servidor não conseguiu responder corretamente. Tente novamente em instantes.";
// The date formatter reads the zone when it is imported, so the zone has to be
// pinned before the imports run.
const originalTimeZone = vi.hoisted(() => {
  const previous = process.env.TZ;

  process.env.TZ = "America/Maceio";

  return previous;
});

afterAll(() => {
  if (originalTimeZone === undefined) {
    delete process.env.TZ;
  } else {
    process.env.TZ = originalTimeZone;
  }
});

beforeEach(() => {
  signInAsAdmin();
  window.localStorage.clear();
  window.sessionStorage.clear();
});

function rowOf(name: string) {
  return screen.getByRole("row", { name: new RegExp(name) });
}

function cellsOf(name: string) {
  return within(rowOf(name))
    .getAllByRole("cell")
    .map((cell) => cell.textContent);
}

describe("User list", () => {
  it("shows the subtitle, the columns and the loading text while the list loads", async () => {
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });

    handleUserApi([]);
    server.use(
      http.get(usersUrl, async () => {
        await gate;

        return HttpResponse.json([seller]);
      }),
    );
    renderAt("/usuarios");

    expect(await screen.findByText("Carregando usuários…")).toBeInTheDocument();

    release();

    expect(await screen.findByRole("row", { name: /Ana Souza/ })).toBeVisible();

    expect(
      await screen.findByText(
        "Não há autocadastro. Cada vendedor é ligado ao vendedor do ERP, que define a carteira.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("columnheader").map((header) => header.textContent),
    ).toEqual([
      "Usuário",
      "Perfil de acesso",
      "Vendedor no ERP",
      "Último acesso",
      "Ações",
    ]);
    expect(screen.queryByText("Carregando usuários…")).not.toBeInTheDocument();
  });

  it("lists users with role names, ERP seller, last access and invitation state", async () => {
    handleUserApi([seller, manager, invitedFinance, expiredAdmin]);
    renderAt("/usuarios");

    expect(await screen.findByRole("row", { name: /Ana Souza/ })).toBeVisible();
    expect(cellsOf("Ana Souza")).toEqual([
      expect.stringMatching(/Ana Souza.*ana@distrilux.com.br/),
      "Vendedor",
      "ANA SOUZA ERP",
      "27/11/2026 12:30",
      "",
    ]);
    expect(cellsOf("Marcos Lima")).toEqual([
      expect.stringMatching(/Marcos Lima.*marcos@distrilux.com.br/),
      "Gerente",
      "—",
      "Nunca acessou",
      "",
    ]);
    expect(cellsOf("Fabiana Costa").slice(0, 4)).toEqual([
      expect.stringMatching(/Fabiana Costa.*fabiana@distrilux.com.br/),
      "Financeiro",
      "—",
      "Convite pendente até 29/11/2026 15:00",
    ]);
    expect(cellsOf("Dora Alves").slice(0, 4)).toEqual([
      expect.stringMatching(/Dora Alves.*dora@distrilux.com.br/),
      "Administrador",
      "—",
      "Convite vencido",
    ]);
  });

  it("shows the failure with its reason and recovers on retry", async () => {
    handleUserApi([seller]);

    let failing = true;

    server.use(
      http.get(usersUrl, () =>
        failing
          ? HttpResponse.json({ title: "x", status: 500 }, { status: 500 })
          : HttpResponse.json([seller]),
      ),
    );
    renderAt("/usuarios");

    expect(await screen.findByText(messages.loadFailure)).toBeInTheDocument();
    expect(screen.getByText(serverReason)).toBeInTheDocument();
    expect(screen.queryByText("SERVER DETAIL")).not.toBeInTheDocument();

    failing = false;
    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Tentar novamente" }));

    expect(await screen.findByRole("row", { name: /Ana Souza/ })).toBeVisible();
    expect(screen.queryByText(messages.loadFailure)).not.toBeInTheDocument();
  });
});

describe("User registration", () => {
  it("registers a manager without an ERP seller name and lists the new user", async () => {
    const api = handleUserApi([seller]);

    renderAt("/usuarios");

    const { user, dialog } = await openRegistrationDialog();

    expect(
      within(dialog).getByRole("heading", { name: "Cadastrar usuário" }),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: "Cancelar" }),
    ).toBeInTheDocument();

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
    await user.click(
      within(dialog).getByRole("button", { name: "Cadastrar usuário" }),
    );

    expect(await screen.findByDisplayValue(expectedLink())).toBeInTheDocument();
    expect(api.registrations).toEqual([
      { name: "Nova Pessoa", email: "nova@distrilux.com.br", role: "MANAGER" },
    ]);

    await user.click(screen.getByRole("button", { name: "Concluir" }));

    expect(
      await screen.findByRole("row", { name: /Nova Pessoa/ }),
    ).toBeVisible();
    expect(cellsOf("Nova Pessoa")[3]).toBe(
      "Convite pendente até 30/11/2026 12:30",
    );
  });

  it("requires one of the available ERP seller names for a seller", async () => {
    const api = handleUserApi([seller]);

    renderAt("/usuarios");

    const { user, dialog } = await openRegistrationDialog();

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

    const erpField = within(dialog).getByLabelText("Vendedor no ERP");
    await waitFor(() => expect(erpField).toBeEnabled());
    expect(
      within(erpField)
        .getAllByRole("option")
        .filter((option) => (option as HTMLOptionElement).value !== "")
        .map((option) => option.textContent),
    ).toEqual(["Ana Souza", "Bruno Lima"]);

    await user.click(
      within(dialog).getByRole("button", { name: "Cadastrar usuário" }),
    );

    expect(api.registrations).toEqual([]);

    await user.selectOptions(erpField, "Bruno Lima");
    await user.click(
      within(dialog).getByRole("button", { name: "Cadastrar usuário" }),
    );

    await waitFor(() =>
      expect(api.registrations).toEqual([
        {
          name: "Bruno Lima",
          email: "bruno@distrilux.com.br",
          role: "SELLER",
          erpSellerName: "Bruno Lima",
        },
      ]),
    );
  });

  it("hides the ERP seller field and sends no ERP seller name after the role changes", async () => {
    const api = handleUserApi([seller]);

    renderAt("/usuarios");

    const { user, dialog } = await openRegistrationDialog();

    await user.type(
      within(dialog).getByLabelText("Nome completo"),
      "Troca Papel",
    );
    await user.type(
      within(dialog).getByLabelText("E-mail"),
      "troca@distrilux.com.br",
    );
    await user.selectOptions(
      within(dialog).getByLabelText("Perfil de acesso"),
      "Vendedor",
    );
    const erpField = within(dialog).getByLabelText("Vendedor no ERP");
    await waitFor(() => expect(erpField).toBeEnabled());
    await user.selectOptions(erpField, "Ana Souza");
    await user.selectOptions(
      within(dialog).getByLabelText("Perfil de acesso"),
      "Financeiro",
    );

    expect(
      within(dialog).queryByLabelText("Vendedor no ERP"),
    ).not.toBeInTheDocument();

    await user.click(
      within(dialog).getByRole("button", { name: "Cadastrar usuário" }),
    );

    await waitFor(() =>
      expect(api.registrations).toEqual([
        {
          name: "Troca Papel",
          email: "troca@distrilux.com.br",
          role: "FINANCE",
        },
      ]),
    );
  });

  it("explains that no ERP seller name is available and blocks seller registration", async () => {
    handleUserApi([seller], { erpSellerNames: [] });
    renderAt("/usuarios");

    const { user, dialog } = await openRegistrationDialog();

    await user.selectOptions(
      within(dialog).getByLabelText("Perfil de acesso"),
      "Vendedor",
    );

    expect(await within(dialog).findByText(messages.noErpSeller)).toBeVisible();
    expect(
      within(dialog).getByRole("button", { name: "Cadastrar usuário" }),
    ).toHaveAttribute("aria-disabled", "true");
  });

  it.each([
    {
      field: "email",
      message: messages.emailConflict,
      label: "E-mail",
    },
    {
      field: "erpSellerName",
      message: messages.erpConflict,
      label: "Vendedor no ERP",
    },
  ])(
    "shows the $field conflict next to its field and keeps the typed data",
    async ({ field, message, label }) => {
      handleUserApi([seller]);
      server.use(http.post(usersUrl, () => conflict(field)));
      renderAt("/usuarios");

      const { user, dialog } = await openRegistrationDialog();

      await user.type(
        within(dialog).getByLabelText("Nome completo"),
        "Conflito",
      );
      await user.type(
        within(dialog).getByLabelText("E-mail"),
        "conflito@distrilux.com.br",
      );
      await user.selectOptions(
        within(dialog).getByLabelText("Perfil de acesso"),
        "Vendedor",
      );
      await waitFor(() =>
        expect(within(dialog).getByLabelText("Vendedor no ERP")).toBeEnabled(),
      );
      await user.selectOptions(
        within(dialog).getByLabelText("Vendedor no ERP"),
        "Ana Souza",
      );
      await user.click(
        within(dialog).getByRole("button", { name: "Cadastrar usuário" }),
      );

      expect(await within(dialog).findByText(message)).toBeVisible();
      expect(within(dialog).getByLabelText(label)).toHaveAccessibleDescription(
        message,
      );
      expect(
        within(dialog).queryByText("SERVER DETAIL"),
      ).not.toBeInTheDocument();
      expect(within(dialog).getByLabelText("Nome completo")).toHaveValue(
        "Conflito",
      );
      expect(within(dialog).getByLabelText("E-mail")).toHaveValue(
        "conflito@distrilux.com.br",
      );
    },
  );

  it("disables the button while pending and shows the connection reason afterwards", async () => {
    handleUserApi([seller]);

    let fail: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      fail = resolve;
    });

    server.use(
      http.post(usersUrl, async () => {
        await gate;

        return HttpResponse.error();
      }),
    );
    renderAt("/usuarios");

    const { user, dialog } = await openRegistrationDialog();

    await user.type(within(dialog).getByLabelText("Nome completo"), "Sem Rede");
    await user.type(
      within(dialog).getByLabelText("E-mail"),
      "semrede@distrilux.com.br",
    );
    await user.selectOptions(
      within(dialog).getByLabelText("Perfil de acesso"),
      "Gerente",
    );
    await user.click(
      within(dialog).getByRole("button", { name: "Cadastrar usuário" }),
    );

    const pending = await within(dialog).findByRole("button", {
      name: "Cadastrando…",
    });

    expect(pending).toBeDisabled();

    fail();

    expect(
      await within(dialog).findByText(failureReasons.connection),
    ).toBeVisible();
    expect(within(dialog).getByLabelText("Nome completo")).toHaveValue(
      "Sem Rede",
    );
    expect(within(dialog).getByLabelText("E-mail")).toHaveValue(
      "semrede@distrilux.com.br",
    );
    expect(
      within(dialog).getByRole("button", { name: "Cadastrar usuário" }),
    ).toBeEnabled();
  });
});

async function registerManager() {
  const { user, dialog } = await openRegistrationDialog();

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

  const writeText = fakeClipboard(() => Promise.resolve());

  await user.click(
    within(dialog).getByRole("button", { name: "Cadastrar usuário" }),
  );

  return { user, writeText };
}

describe("Invitation link delivery", () => {
  it("shows the link in a read-only field and copies exactly that link", async () => {
    handleUserApi([seller]);
    renderAt("/usuarios");

    const { user, writeText } = await registerManager();
    const field = await screen.findByDisplayValue(expectedLink());

    expect(field).toHaveAttribute("readonly");
    expect(
      within(screen.getByRole("dialog")).getByText(
        /Vale até 30\/11\/2026 12:30/,
      ),
    ).toBeVisible();

    await user.click(
      screen.getByRole("button", { name: "Copiar link de acesso" }),
    );

    expect(writeText).toHaveBeenCalledExactlyOnceWith(expectedLink());
    expect(await screen.findByText(messages.copied)).toBeVisible();
  });

  it("tells the administrator to copy manually when the clipboard refuses", async () => {
    handleUserApi([seller]);
    renderAt("/usuarios");

    const { user } = await registerManager();
    const field = await screen.findByDisplayValue(expectedLink());

    fakeClipboard(() => Promise.reject(new DOMException("denied")));
    await user.click(
      screen.getByRole("button", { name: "Copiar link de acesso" }),
    );

    expect(await screen.findByText(messages.copyRefused)).toBeVisible();
    expect(screen.queryByText(messages.copied)).not.toBeInTheDocument();
    expect(field).toBeVisible();
    expect(field).not.toBeDisabled();
  });

  it("does not show the link again after closing and reloading", async () => {
    handleUserApi([seller]);

    const queryClient = createQueryClient();

    renderAt("/usuarios", queryClient);
    const { user } = await registerManager();

    await screen.findByDisplayValue(expectedLink());
    await user.click(screen.getByRole("button", { name: "Concluir" }));

    expect(
      queryClient
        .getMutationCache()
        .getAll()
        .some((mutation) =>
          JSON.stringify(mutation.state.data ?? null).includes(token),
        ),
    ).toBe(false);

    expect(screen.queryByDisplayValue(expectedLink())).not.toBeInTheDocument();
    expect(document.body).not.toHaveTextContent(token);

    cleanup();
    renderAt("/usuarios", createQueryClient());

    expect(
      await screen.findByRole("row", { name: /Nova Pessoa/ }),
    ).toBeVisible();
    expect(screen.queryByDisplayValue(expectedLink())).not.toBeInTheDocument();
    expect(document.body.innerHTML).not.toContain(token);

    for (const storage of [window.localStorage, window.sessionStorage]) {
      expect(JSON.stringify({ ...storage })).not.toContain(token);
    }
  });
});

describe("New invitation link", () => {
  it("renews an expired invitation, shows the link and updates the row", async () => {
    const api = handleUserApi([seller, expiredAdmin]);

    renderAt("/usuarios");

    const user = userEvent.setup();
    const row = await screen.findByRole("row", { name: /Dora Alves/ });

    expect(cellsOf("Dora Alves")[3]).toBe("Convite vencido");

    await user.click(
      within(row).getByRole("button", { name: "Gerar novo link" }),
    );

    const confirmation = await screen.findByRole("dialog");

    expect(
      within(confirmation).getByText(
        "Gerar um novo link para Dora Alves? O link anterior deixa de funcionar.",
      ),
    ).toBeVisible();

    fakeClipboard(() => Promise.resolve());
    await user.click(
      within(confirmation).getByRole("button", { name: "Gerar novo link" }),
    );

    expect(await screen.findByDisplayValue(expectedLink())).toBeInTheDocument();
    expect(api.invitationRequests).toEqual([expiredAdmin.id]);
    expect(
      within(screen.getByRole("dialog")).getByText(
        /Vale até 30\/11\/2026 12:30/,
      ),
    ).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Concluir" }));

    await waitFor(() =>
      expect(cellsOf("Dora Alves")[3]).toBe(
        "Convite pendente até 30/11/2026 12:30",
      ),
    );
  });

  it("shows the failure reason when the new link cannot be generated", async () => {
    handleUserApi([invitedFinance]);
    server.use(
      http.post(invitationsUrl(invitedFinance.id), () => HttpResponse.error()),
    );
    renderAt("/usuarios");

    const user = userEvent.setup();
    const row = await screen.findByRole("row", { name: /Fabiana Costa/ });

    await user.click(
      within(row).getByRole("button", { name: "Gerar novo link" }),
    );
    await user.click(
      within(await screen.findByRole("dialog")).getByRole("button", {
        name: "Gerar novo link",
      }),
    );

    expect(await screen.findByText(failureReasons.connection)).toBeVisible();
    expect(screen.queryByDisplayValue(expectedLink())).not.toBeInTheDocument();
  });

  it("sends no request when the renewal is cancelled", async () => {
    const api = handleUserApi([invitedFinance]);

    renderAt("/usuarios");

    const user = userEvent.setup();
    const row = await screen.findByRole("row", { name: /Fabiana Costa/ });

    await user.click(
      within(row).getByRole("button", { name: "Gerar novo link" }),
    );
    await user.click(
      within(await screen.findByRole("dialog")).getByRole("button", {
        name: "Cancelar",
      }),
    );

    expect(api.invitationRequests).toEqual([]);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("offers the action only on pending and expired invitations", async () => {
    handleUserApi([seller, manager, invitedFinance, expiredAdmin]);
    renderAt("/usuarios");

    await screen.findByRole("row", { name: /Ana Souza/ });

    for (const name of ["Ana Souza", "Marcos Lima"]) {
      expect(
        within(rowOf(name)).queryByRole("button", { name: "Gerar novo link" }),
      ).not.toBeInTheDocument();
    }

    for (const name of ["Fabiana Costa", "Dora Alves"]) {
      expect(
        within(rowOf(name)).getByRole("button", { name: "Gerar novo link" }),
      ).toBeVisible();
    }

    expect(
      screen.getAllByRole("button", { name: "Gerar novo link" }),
    ).toHaveLength(2);
  });
});

it("orders access from most recent by default and filters without a request", async () => {
  const api = handleUserApi([
    manager,
    seller,
    { ...expiredAdmin, lastLoginAt: "2026-11-28T15:30:00Z" },
  ]);
  renderAt("/usuarios");
  await screen.findByRole("row", { name: /Ana Souza/ });
  const dropdown = screen.getByRole("combobox", { name: "Ordenar por" });
  const rows = () => screen.getAllByRole("row").slice(1);
  expect(dropdown).toHaveDisplayValue("Acesso mais recente primeiro");
  expect(
    within(dropdown).queryByRole("option", { name: "Ordem padrão" }),
  ).not.toBeInTheDocument();
  expect(rows()[0]).toHaveTextContent("Dora Alves");
  expect(rows()[2]).toHaveTextContent("Marcos Lima");

  const user = userEvent.setup();
  await user.selectOptions(dropdown, "oldest");
  expect(rows()[0]).toHaveTextContent("Marcos Lima");
  expect(rows()[1]).toHaveTextContent("Ana Souza");
  await user.type(screen.getByRole("searchbox"), "ánA");
  expect(rows()).toHaveLength(1);
  expect(rows()[0]).toHaveTextContent("Ana Souza");
  expect(screen.getByText("1 de 3 usuários")).toBeVisible();
  expect(api.listRequests).toBe(1);
});

// The identity of the signed-in administrator in the session simulation.
const signedInAdmin = {
  ...expiredAdmin,
  id: "3f0c8a52-6d1e-4b7a-9c43-2a5e8f1b7d90",
  name: "Lucas Moura",
  email: "lucas@distrilux.com.br",
  status: "ACTIVE" as const,
  lastLoginAt: "2026-11-28T10:00:00Z",
  invitationExpiresAt: null,
};

const bodyRows = () => screen.getAllByRole("row").slice(1);
const rowNames = () =>
  bodyRows().map((row) => within(row).getAllByRole("cell")[0]?.textContent);

describe("User list texts", () => {
  it("shows the subtitle, the section with the count and the note", async () => {
    handleUserApi([seller, manager]);
    renderAt("/usuarios");

    await screen.findByRole("row", { name: /Ana Souza/ });

    expect(
      screen.getByText("Gerencie os usuários e seus acessos ao portal."),
    ).toBeInTheDocument();
    const section = screen
      .getByRole("heading", { name: "Usuários cadastrados" })
      .closest("section")!;
    expect(section).toHaveTextContent("2 usuários");
    expect(
      screen.getByText(
        "Não há autocadastro. Cada vendedor é ligado ao vendedor do ERP, que define a carteira.",
      ),
    ).toBeInTheDocument();
  });

  it("writes 1 usuário for a single user", async () => {
    handleUserApi([seller]);
    renderAt("/usuarios");

    await screen.findByRole("row", { name: /Ana Souza/ });

    const section = screen
      .getByRole("heading", { name: "Usuários cadastrados" })
      .closest("section")!;
    expect(section).toHaveTextContent("1 usuário");
    expect(section).not.toHaveTextContent("1 usuários");
  });

  it("says that no user is registered and offers no search for an empty list", async () => {
    handleUserApi([]);
    renderAt("/usuarios");

    expect(await screen.findByText("Nenhum usuário cadastrado.")).toBeVisible();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(screen.queryByRole("searchbox")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("combobox", { name: "Perfil de acesso" }),
    ).not.toBeInTheDocument();
  });

  it("hides the role icons from assistive technology and writes the role name", async () => {
    handleUserApi([seller, manager, invitedFinance, expiredAdmin]);
    renderAt("/usuarios");

    await screen.findByRole("row", { name: /Ana Souza/ });

    for (const [name, role] of [
      ["Ana Souza", "Vendedor"],
      ["Marcos Lima", "Gerente"],
      ["Fabiana Costa", "Financeiro"],
      ["Dora Alves", "Administrador"],
    ] as const) {
      const cell = within(rowOf(name)).getByRole("cell", { name: role });
      const icons = cell.querySelectorAll("svg");
      expect(icons).toHaveLength(1);
      expect(icons[0]).toHaveAttribute("aria-hidden", "true");
    }
  });

  it("marks only the row of the signed-in administrator with (você)", async () => {
    handleUserApi([seller, signedInAdmin, manager]);
    renderAt("/usuarios");

    await screen.findByRole("row", { name: /Lucas Moura/ });

    expect(cellsOf("Lucas Moura")[0]).toMatch(/Lucas Moura \(você\)/);
    expect(cellsOf("Ana Souza")[0]).not.toContain("(você)");
    expect(cellsOf("Marcos Lima")[0]).not.toContain("(você)");
    expect(screen.getAllByText(/\(você\)/)).toHaveLength(1);
  });
});

describe("User search, filter and order", () => {
  it("offers the profile filter with every profile", async () => {
    handleUserApi([seller, manager]);
    renderAt("/usuarios");

    await screen.findByRole("row", { name: /Ana Souza/ });

    const filter = screen.getByRole("combobox", { name: "Perfil de acesso" });
    expect(filter).toHaveDisplayValue("Todos os perfis");
    expect(
      within(filter)
        .getAllByRole("option")
        .map((option) => option.textContent),
    ).toEqual([
      "Todos os perfis",
      "Vendedor",
      "Gerente",
      "Financeiro",
      "Administrador",
    ]);
    expect(
      within(screen.getByRole("combobox", { name: "Ordenar por" }))
        .getAllByRole("option")
        .map((option) => option.textContent),
    ).toEqual(["Acesso mais recente primeiro", "Acesso mais antigo primeiro"]);
  });

  it("keeps only the chosen profile, in the chosen order, without a request", async () => {
    const api = handleUserApi([
      {
        ...manager,
        id: "aaaaaaaa-aaaa-4aaa-8aaa-000000000001",
        name: "Gerente Antigo",
        lastLoginAt: "2026-11-01T10:00:00Z",
      },
      seller,
      {
        ...manager,
        id: "aaaaaaaa-aaaa-4aaa-8aaa-000000000002",
        name: "Gerente Novo",
        lastLoginAt: "2026-11-20T10:00:00Z",
      },
    ]);
    renderAt("/usuarios");
    await screen.findByRole("row", { name: /Ana Souza/ });
    const user = userEvent.setup();

    await user.selectOptions(
      screen.getByRole("combobox", { name: "Perfil de acesso" }),
      "Gerente",
    );

    expect(rowNames()).toEqual([
      expect.stringContaining("Gerente Novo"),
      expect.stringContaining("Gerente Antigo"),
    ]);
    expect(screen.getByText("2 de 3 usuários")).toBeVisible();

    await user.selectOptions(
      screen.getByRole("combobox", { name: "Ordenar por" }),
      "oldest",
    );

    expect(rowNames()).toEqual([
      expect.stringContaining("Gerente Antigo"),
      expect.stringContaining("Gerente Novo"),
    ]);
    expect(api.listRequests).toBe(1);
  });

  it("applies the search and the filter together", async () => {
    handleUserApi([
      seller,
      manager,
      {
        ...manager,
        id: "aaaaaaaa-aaaa-4aaa-8aaa-000000000003",
        name: "Ana Gerente",
        email: "anag@distrilux.com.br",
      },
    ]);
    renderAt("/usuarios");
    await screen.findByRole("row", { name: /Ana Souza/ });
    const user = userEvent.setup();

    await user.type(screen.getByRole("searchbox"), "ana");
    expect(bodyRows()).toHaveLength(2);

    await user.selectOptions(
      screen.getByRole("combobox", { name: "Perfil de acesso" }),
      "Gerente",
    );

    expect(bodyRows()).toHaveLength(1);
    expect(bodyRows()[0]).toHaveTextContent("Ana Gerente");
    expect(screen.getByText("1 de 3 usuários")).toBeVisible();
  });

  it("finds users by e-mail", async () => {
    handleUserApi([seller, manager, invitedFinance]);
    renderAt("/usuarios");
    await screen.findByRole("row", { name: /Ana Souza/ });

    await userEvent.setup().type(screen.getByRole("searchbox"), "FABIANA@");

    expect(bodyRows()).toHaveLength(1);
    expect(bodyRows()[0]).toHaveTextContent("Fabiana Costa");
  });

  it("finds a name with an accent in the data by typing without it", async () => {
    const api = handleUserApi([
      seller,
      manager,
      {
        ...invitedFinance,
        id: "aaaaaaaa-aaaa-4aaa-8aaa-000000000004",
        name: "João Ferreira",
        email: "jf@distrilux.com.br",
      },
    ]);
    renderAt("/usuarios");
    await screen.findByRole("row", { name: /Ana Souza/ });

    await userEvent.setup().type(screen.getByRole("searchbox"), "joao");

    expect(bodyRows()).toHaveLength(1);
    expect(bodyRows()[0]).toHaveTextContent("João Ferreira");
    expect(screen.getByText("1 de 3 usuários")).toBeVisible();
    expect(api.listRequests).toBe(1);
  });

  it("announces that no user was found and leaves the hidden rows out of the reading and focus order", async () => {
    handleUserApi([seller, manager, invitedFinance, expiredAdmin]);
    renderAt("/usuarios");
    await screen.findByRole("row", { name: /Ana Souza/ });

    await userEvent.setup().type(screen.getByRole("searchbox"), "zzzz");

    expect(
      await screen.findByText("Nenhum usuário encontrado.", {
        selector: "[role=status]",
      }),
    ).toBeVisible();
    expect(screen.queryAllByRole("row")).toHaveLength(1);
    expect(
      screen.queryAllByRole("button", { name: "Gerar novo link" }),
    ).toHaveLength(0);
    expect(screen.getByText("0 de 4 usuários")).toBeVisible();

    const hidden = document.querySelectorAll("tbody tr");
    expect(hidden).toHaveLength(4);
    for (const row of hidden) {
      expect(row).toHaveAttribute("aria-hidden", "true");
      expect(row).toHaveAttribute("inert");
    }
  });

  it("takes the filtered rows out of the reading and focus order and brings them back", async () => {
    handleUserApi([seller, manager, invitedFinance]);
    renderAt("/usuarios");
    await screen.findByRole("row", { name: /Ana Souza/ });
    const user = userEvent.setup();

    await user.selectOptions(
      screen.getByRole("combobox", { name: "Perfil de acesso" }),
      "Gerente",
    );

    expect(bodyRows()).toHaveLength(1);
    const away = document.querySelectorAll("tbody tr[inert]");
    expect(away).toHaveLength(2);
    for (const row of away) {
      expect(row).toHaveAttribute("aria-hidden", "true");
    }
    expect(
      screen.queryByRole("button", { name: "Gerar novo link" }),
    ).not.toBeInTheDocument();

    await user.selectOptions(
      screen.getByRole("combobox", { name: "Perfil de acesso" }),
      "Todos os perfis",
    );

    expect(bodyRows()).toHaveLength(3);
    expect(document.querySelectorAll("tbody tr[inert]")).toHaveLength(0);
  });

  it("orders by last sign-in, with never signed in last, then oldest first", async () => {
    handleUserApi([
      { ...seller, lastLoginAt: "2026-12-05T10:00:00Z" },
      { ...manager, name: "Bruno Lima" },
      {
        ...seller,
        id: "aaaaaaaa-aaaa-4aaa-8aaa-000000000005",
        name: "Carla Dias",
        lastLoginAt: "2026-12-06T10:00:00Z",
      },
    ]);
    renderAt("/usuarios");
    await screen.findByRole("row", { name: /Ana Souza/ });

    expect(
      screen.getByRole("combobox", { name: "Ordenar por" }),
    ).toHaveDisplayValue("Acesso mais recente primeiro");
    expect(rowNames()).toEqual([
      expect.stringContaining("Carla Dias"),
      expect.stringContaining("Ana Souza"),
      expect.stringContaining("Bruno Lima"),
    ]);

    await userEvent
      .setup()
      .selectOptions(
        screen.getByRole("combobox", { name: "Ordenar por" }),
        "Acesso mais antigo primeiro",
      );

    expect(rowNames()).toEqual([
      expect.stringContaining("Bruno Lima"),
      expect.stringContaining("Ana Souza"),
      expect.stringContaining("Carla Dias"),
    ]);
  });

  it("keeps the order received for users with the same last sign-in, in both orders", async () => {
    const same = "2026-12-01T10:00:00Z";
    handleUserApi([
      {
        ...seller,
        id: "aaaaaaaa-aaaa-4aaa-8aaa-000000000011",
        name: "Zilda Tie",
        lastLoginAt: same,
      },
      {
        ...manager,
        id: "aaaaaaaa-aaaa-4aaa-8aaa-000000000012",
        name: "Bia Never",
      },
      {
        ...seller,
        id: "aaaaaaaa-aaaa-4aaa-8aaa-000000000013",
        name: "Abel Tie",
        lastLoginAt: same,
      },
      {
        ...manager,
        id: "aaaaaaaa-aaaa-4aaa-8aaa-000000000014",
        name: "Zeca Never",
      },
      {
        ...seller,
        id: "aaaaaaaa-aaaa-4aaa-8aaa-000000000015",
        name: "Mara Tie",
        lastLoginAt: same,
      },
    ]);
    renderAt("/usuarios");
    await screen.findByRole("row", { name: /Zilda Tie/ });

    expect(rowNames()).toEqual([
      expect.stringContaining("Zilda Tie"),
      expect.stringContaining("Abel Tie"),
      expect.stringContaining("Mara Tie"),
      expect.stringContaining("Bia Never"),
      expect.stringContaining("Zeca Never"),
    ]);

    await userEvent
      .setup()
      .selectOptions(
        screen.getByRole("combobox", { name: "Ordenar por" }),
        "oldest",
      );

    expect(rowNames()).toEqual([
      expect.stringContaining("Bia Never"),
      expect.stringContaining("Zeca Never"),
      expect.stringContaining("Zilda Tie"),
      expect.stringContaining("Abel Tie"),
      expect.stringContaining("Mara Tie"),
    ]);
  });
});
