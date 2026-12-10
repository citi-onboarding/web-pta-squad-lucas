import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { emptyReport } from "@/features/historical-load/__tests__/fixtures";
import { server } from "@/shared/testing/msw/server";
import { apiUrl } from "@/shared/testing/test-api-client";

import {
  buildUser,
  clickSignOut,
  handleIdentity,
  handleSignOut,
  problem,
  renderAt,
} from "./testing/router-harness";

const underConstruction = "Em construção";
const explanation = "Esta tela ainda não faz parte da entrega atual.";
const erpStatus =
  /^(ERP sincronizado em|Sincronizado com o ERP em) 27\/11\/2026 14:05$/;

const signInAs = (role: string) =>
  handleIdentity(() => HttpResponse.json(buildUser(role)));

const menu = () => screen.findByRole("navigation", { name: "Menu principal" });

async function expectStatusInHeader() {
  await screen.findAllByText(erpStatus);
  const announcements = screen
    .getAllByRole("status")
    .filter(
      (element) =>
        erpStatus.test(element.textContent ?? "") &&
        !element.closest('section[aria-label="Integração com o ERP"]'),
    );
  expect(announcements).toHaveLength(1);
  const header = announcements[0]?.closest(".shell-header");
  expect(
    header,
    "the ERP announcement belongs to the workspace header",
  ).not.toBeNull();
  expect(header).toBeDefined();
  expect(header?.children).toHaveLength(1);
  expect(header?.querySelector("nav, h1, h2, hr, [role=separator]")).toBeNull();
}

describe("internal page frame", () => {
  it.each([
    {
      role: "SELLER",
      path: "/clientes",
      current: "Clientes",
      title: "Vendedor",
    },
    {
      role: "MANAGER",
      path: "/painel",
      current: "Painel do comercial",
      title: "Gerente",
    },
    {
      role: "FINANCE",
      path: "/financeiro/fila",
      current: "Fila do financeiro",
      title: "Financeiro",
    },
    {
      role: "ADMIN",
      path: "/carga",
      current: "Carga do histórico",
      title: "Administrador",
    },
  ])(
    "frames a $role page with the brand, current entry, name and role",
    async ({ role, path, current, title }) => {
      signInAs(role);
      server.use(
        http.get(apiUrl("api/v1/historical-load/report"), () =>
          HttpResponse.json(emptyReport),
        ),
      );
      renderAt(path);

      const nav = await menu();

      expect(within(nav).getByRole("link", { name: current })).toHaveAttribute(
        "aria-current",
        "page",
      );
      expect(
        within(nav)
          .getAllByRole("link")
          .filter((link) => link.hasAttribute("aria-current")),
      ).toHaveLength(1);
      expect(
        screen.getByRole("img", { name: "DistriLux" }),
      ).toBeInTheDocument();
      expect(screen.getByText("Test User")).toBeInTheDocument();
      expect(screen.getByText(title, { selector: "span" })).toBeInTheDocument();
      await expectStatusInHeader();
    },
  );

  it("frames the refusal of a page the role may not open", async () => {
    signInAs("SELLER");
    renderAt("/usuarios");

    expect(
      await screen.findByText("Você não tem acesso a esta página"),
    ).toBeInTheDocument();
    expect(await menu()).toBeInTheDocument();
    await expectStatusInHeader();
    expect(screen.getByRole("img", { name: "DistriLux" })).toBeInTheDocument();
  });

  it("reports a failed sign-out inside the frame", async () => {
    signInAs("SELLER");
    handleSignOut(() => problem(500));
    renderAt("/clientes");
    await menu();
    await clickSignOut();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não foi possível sair. Você continua conectado.",
    );
    expect(screen.getByText("Test User")).toBeInTheDocument();
  });

  it.each([
    { role: "FINANCE", path: "/pedidos", title: "Pedidos" },
    { role: "FINANCE", path: "/financeiro/fila", title: "Fila do financeiro" },
  ])(
    "shows $path under construction, under the ERP status",
    async ({ role, path, title }) => {
      signInAs(role);
      renderAt(path);

      expect(
        await screen.findByRole("heading", { name: title }),
      ).toBeInTheDocument();
      expect(screen.getByText(underConstruction)).toBeInTheDocument();
      expect(screen.getByText(explanation)).toBeInTheDocument();
      await expectStatusInHeader();
    },
  );

  it("shows the customer search on /clientes, under the ERP status", async () => {
    signInAs("SELLER");
    renderAt("/clientes");

    expect(
      await screen.findByRole("searchbox", {
        name: "Buscar cliente por nome, código ou CNPJ",
      }),
    ).toBeInTheDocument();
    expect(screen.queryByText(underConstruction)).not.toBeInTheDocument();
    await expectStatusInHeader();
  });

  // Regression coverage: the features keep working inside the frame.
  it.each([
    {
      role: "SELLER",
      path: "/clientes-em-risco",
      heading: "Clientes em risco",
      endpoint: "api/v1/churn-risk",
    },
    {
      role: "ADMIN",
      path: "/usuarios",
      heading: "Usuários",
      endpoint: "api/v1/users",
    },
    {
      role: "MANAGER",
      path: "/contratos",
      heading: "Contratos e avisos",
      endpoint: "api/v1/contracts",
    },
    {
      role: "ADMIN",
      path: "/sincronizacao",
      heading: "Sincronização com o ERP",
      endpoint: "api/v1/sync/runs",
    },
  ])(
    "keeps the feature of $path in the real portal",
    async ({ role, path, heading, endpoint }) => {
      const requests: Request[] = [];

      signInAs(role);
      server.use(
        http.get(apiUrl(endpoint), ({ request }) => {
          requests.push(request.clone());

          return HttpResponse.json(
            endpoint === "api/v1/churn-risk"
              ? { items: [], sellers: [], segments: [], calculatedAt: null }
              : [],
          );
        }),
      );
      renderAt(path);

      expect(
        await screen.findByRole("heading", { name: heading }),
      ).toBeInTheDocument();
      await expect.poll(() => requests.length).toBeGreaterThan(0);
      expect(screen.queryByText(underConstruction)).not.toBeInTheDocument();
      await expectStatusInHeader();
    },
  );
});
