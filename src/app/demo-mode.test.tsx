import { act, cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { server } from "@/shared/testing/msw/server";

import { loadDemoMode } from "./load-demo-mode";
import { renderAt, signInHeading } from "./testing/router-harness";

const notice = "Demonstração · pessoas fictícias, sem dados reais";
const people = [
  ["Patrícia Lins", "Vendedora", "Clientes"],
  ["Fernanda Cavalcanti", "Gerente", "Painel do comercial"],
  ["Sérgio Barros", "Financeiro", "Fila do financeiro"],
  ["Lucas Moura", "Administrador", "Usuários"],
] as const;

const requests: string[] = [];
const record = ({ request }: { request: Request }) => {
  requests.push(request.url);
};

beforeAll(async () => {
  vi.stubEnv("VITE_DEMO_MODE", "true");
  await loadDemoMode();
});

beforeEach(() => {
  requests.length = 0;
  window.sessionStorage.clear();
  server.events.on("request:start", record);
});

afterEach(() => server.events.removeListener("request:start", record));

const demoSwitch = () =>
  screen.findByRole("switch", { name: "Modo demonstração" });

async function choose(name: string) {
  const actor = userEvent.setup();

  await actor.click(await demoSwitch());
  await actor.click(screen.getByRole("button", { name: new RegExp(name) }));
}

const noticeText = () =>
  screen.getByRole("complementary", { name: "Aviso de demonstração" });

describe("demo mode", () => {
  it("reveals the people only while the switch is on", async () => {
    renderAt("/entrar");

    const toggle = await demoSwitch();
    const actor = userEvent.setup();

    expect(toggle).toHaveAttribute("aria-checked", "false");
    expect(
      screen.queryByRole("button", { name: /Patrícia Lins/ }),
    ).not.toBeInTheDocument();

    await actor.click(toggle);

    expect(toggle).toHaveAttribute("aria-checked", "true");
    for (const [name, title] of people) {
      expect(
        screen.getByRole("button", { name: new RegExp(name) }),
      ).toHaveTextContent(title);
    }
    expect(screen.getByText(/nenhuma\s+senha é usada/)).toBeInTheDocument();

    await actor.click(toggle);

    expect(
      screen.queryByRole("button", { name: /Patrícia Lins/ }),
    ).not.toBeInTheDocument();
    expect(requests).toEqual([]);
  });

  it.each(people)(
    "signs in as %s without a password or any request",
    async (name, title, destination) => {
      const router = renderAt("/entrar");

      await choose(name);

      expect(
        await screen.findByRole("heading", { name: destination }),
      ).toBeInTheDocument();
      expect(noticeText()).toHaveTextContent(notice);
      expect(screen.getByText(name)).toBeInTheDocument();
      expect(screen.getByText(title, { selector: "span" })).toBeInTheDocument();
      expect(screen.getByText("Em construção")).toBeInTheDocument();
      expect(screen.queryByRole("status")).not.toBeInTheDocument();
      expect(router.state.location.pathname).not.toBe("/entrar");
      expect(requests).toEqual([]);
    },
  );

  it.each([
    { name: "Lucas Moura", path: "/usuarios", title: "Usuários" },
    {
      name: "Lucas Moura",
      path: "/sincronizacao",
      title: "Sincronização com o ERP",
    },
    {
      name: "Fernanda Cavalcanti",
      path: "/contratos",
      title: "Contratos e avisos",
    },
  ])("keeps $path under construction", async ({ name, path, title }) => {
    const router = renderAt("/entrar");

    await choose(name);
    await screen.findByRole("navigation");
    await act(() => router.navigate(path));

    expect(
      await screen.findByRole("heading", { name: title }),
    ).toBeInTheDocument();
    expect(screen.getByText("Em construção")).toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(requests).toEqual([]);
  });

  it("keeps the simulated session over a reload and ends it with Sair", async () => {
    const router = renderAt("/entrar");

    await choose("Patrícia Lins");
    await screen.findByRole("navigation");

    // A reload builds everything again over the same tab storage.
    cleanup();

    const reloaded = renderAt("/clientes");

    await screen.findByRole("heading", { name: "Clientes" });
    expect(reloaded.state.location.pathname).toBe("/clientes");
    expect(router.state.location.pathname).toBe("/clientes");

    await userEvent.setup().click(screen.getByRole("button", { name: "Sair" }));

    expect(
      await screen.findByRole("heading", { name: signInHeading }),
    ).toBeInTheDocument();
    expect(reloaded.state.location.pathname).toBe("/entrar");
    await act(() => reloaded.navigate("/clientes"));
    await screen.findByRole("heading", { name: signInHeading });
    expect(requests).toEqual([]);
  });

  it("refuses the role's missing pages and unknown e-mails", async () => {
    const router = renderAt("/entrar");
    const actor = userEvent.setup();

    await actor.type(
      await screen.findByRole("textbox", { name: "E-mail corporativo" }),
      "alguem@distrilux.com.br",
    );
    await actor.type(screen.getByLabelText("Senha"), "qualquer");
    await actor.click(screen.getByRole("button", { name: "Entrar" }));
    expect(
      await screen.findByText(/E-mail ou senha incorretos\./),
    ).toBeInTheDocument();

    await choose("Patrícia Lins");
    await screen.findByRole("navigation");
    await act(() => router.navigate("/usuarios"));

    const refusal = await screen.findByText(
      "Você não tem acesso a esta página",
    );

    expect(refusal).toBeInTheDocument();
    expect(within(noticeText()).getByText("Demonstração")).toBeInTheDocument();
    expect(requests).toEqual([]);
  });
});
