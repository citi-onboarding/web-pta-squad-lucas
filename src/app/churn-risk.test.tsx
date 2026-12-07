import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import {
  riskItems,
  riskList,
  savedContact,
} from "@/features/churn-risk/__tests__/fixtures";
import { weeklyRevenue } from "@/features/dashboard/__tests__/fixtures";
import { overdueCustomersFixture } from "@/features/overdue-customers/__tests__/fixtures";
import { server } from "@/shared/testing/msw/server";
import { apiUrl } from "@/shared/testing/test-api-client";

import {
  handleSession,
  problem,
  renderAt,
  signInHeading,
  unauthorized,
} from "./testing/router-harness";

const path = "/clientes-em-risco";
const endpoint = apiUrl("api/v1/churn-risk");
const tableName = "Clientes em risco";

function mockList(role = "MANAGER") {
  handleSession(role);
  const requests: URLSearchParams[] = [];
  server.use(
    http.get(endpoint, ({ request }) => {
      const filters = new URL(request.url).searchParams;
      requests.push(filters);
      const sellerId = filters.get("sellerId");
      const segment = filters.get("segment");
      const visible =
        role === "SELLER"
          ? [riskItems[0], { ...riskItems[1], seller: riskItems[0].seller }]
          : riskItems;
      return HttpResponse.json({
        ...riskList,
        items: visible.filter(
          (row) =>
            (!sellerId || row.seller.id === sellerId) &&
            (!segment || row.segment === segment),
        ),
      });
    }),
    http.get(apiUrl("api/v1/dashboard/weekly-revenue"), () =>
      HttpResponse.json(weeklyRevenue),
    ),
    http.get(apiUrl("api/v1/overdue-customers"), () =>
      HttpResponse.json(overdueCustomersFixture),
    ),
  );
  return requests;
}

const findTable = () => screen.findByRole("table", { name: tableName });

describe("churn risk routes", () => {
  it("lists ranked risks and the three summary cards on the manager page", async () => {
    mockList();
    renderAt(path);

    const table = await findTable();
    const syncPill = await screen.findByText(/^ERP sincronizado em /);
    expect(screen.getByRole("main")).toContainElement(syncPill);
    expect(
      screen.queryByText(/^Sincronizado com o ERP em /),
    ).not.toBeInTheDocument();
    expect(within(table).getAllByRole("row").slice(1)).toEqual([
      within(table).getByRole("row", { name: /Instaladora Garanhuns/ }),
      within(table).getByRole("row", { name: /Materiais Seridó/ }),
    ]);
    expect(screen.getByText(/último: 23\/11\/2026/i)).toBeVisible();
    for (const [name, revenue] of [
      ["Risco alto", /R\$\s*48\.200/],
      ["Risco médio", /R\$\s*212\.400/],
    ] as const) {
      const summary = within(screen.getByRole("region", { name }));
      expect(summary.getByText("1", { exact: true })).toBeVisible();
      expect(summary.getByText(revenue)).toBeVisible();
    }
    expect(screen.getByText("Já contatados")).toBeVisible();
    expect(within(table).getByText("02/09/2026")).toBeVisible();
    expect(within(table).getByText(/R\$\s*48\.200/)).toBeVisible();
    expect(
      within(table).getByRole("link", { name: /Instaladora Garanhuns/ }),
    ).toHaveAttribute("href", `/clientes-em-risco/${riskItems[0].customerId}`);
  });

  it.each(["MANAGER", "FINANCE"])(
    "opens the risk page from the sidebar for %s without adding a dashboard tab",
    async (role) => {
      const requests = mockList(role);
      const router = renderAt("/painel");

      const dashboardTabs = await screen.findByRole("tablist", {
        name: "Seções do painel",
      });
      expect(within(dashboardTabs).getAllByRole("tab")).toHaveLength(3);
      expect(
        within(dashboardTabs).getByRole("tab", { name: "Semana" }),
      ).toBeVisible();
      expect(
        within(dashboardTabs).getByRole("tab", { name: "Clientes em atraso" }),
      ).toBeVisible();
      expect(
        within(dashboardTabs).getByRole("tab", { name: /Evolução mensal/ }),
      ).toBeVisible();
      expect(requests).toHaveLength(0);

      const sidebar = screen.getByRole("navigation", {
        name: "Menu principal",
      });
      const links = within(sidebar).getAllByRole("link");
      const portal = within(sidebar).getByRole("link", {
        name: "Painel do comercial",
      });
      const risk = within(sidebar).getByRole("link", { name: tableName });
      expect(links[links.indexOf(portal) + 1]).toBe(risk);
      await userEvent.setup().click(risk);
      expect(router.state.location.pathname).toBe(path);
      expect(
        within(await findTable()).getByText("Instaladora Garanhuns Ltda"),
      ).toBeVisible();
    },
  );

  it("combines seller and segment filters with customer code and name search", async () => {
    const requests = mockList();
    const user = userEvent.setup();
    renderAt(path);
    await findTable();

    await user.selectOptions(
      screen.getByRole("combobox", { name: "Carteira" }),
      "seller-juliana",
    );
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Segmento" }),
      "Revendas",
    );
    await waitFor(() => {
      expect(requests.at(-1)?.get("sellerId")).toBe("seller-juliana");
      expect(requests.at(-1)?.get("segment")).toBe("Revendas");
      expect(
        screen.getByRole("region", { name: "Já contatados" }),
      ).toHaveTextContent(/de 1 cliente/);
    });
    expect(
      within(await findTable()).getByText("Materiais Seridó EIRELI"),
    ).toBeVisible();
    expect(
      screen.queryByText("Instaladora Garanhuns Ltda"),
    ).not.toBeInTheDocument();

    const search = screen.getByLabelText("Buscar cliente");
    await user.type(search, "C0016");
    expect(await screen.findByText(/nenhum cliente/i)).toBeVisible();
    await user.clear(search);
    await user.type(search, "C0015");
    expect(
      within(await findTable()).getByText("Materiais Seridó EIRELI"),
    ).toBeVisible();
    await user.clear(search);
    await user.type(search, "Materiais");
    expect(
      within(await findTable()).getByText("Materiais Seridó EIRELI"),
    ).toBeVisible();
  });

  it("opens the linked customer card with the keyboard and shows the calculated risk", async () => {
    const customer = riskItems[0];
    mockList();
    server.use(
      http.get(apiUrl(`api/v1/churn-risk/${customer.customerId}`), () =>
        HttpResponse.json({
          lastPurchaseDate: "2026-09-02",
          portalOrders: [
            {
              id: "4bdf503e-244f-4300-96f2-9765fa25b7d9",
              erpOrderNumber: 1033,
              status: "REJECTED",
              createdAt: "2026-11-13T14:00:00.000Z",
              totalCents: 359400,
            },
          ],
        }),
      ),
      http.get(apiUrl(`api/v1/customers/${customer.customerId}`), () =>
        HttpResponse.json({
          id: customer.customerId,
          erpId: customer.customerCode,
          name: customer.customerName,
          cnpj: "61636375000137",
          city: "Recife",
          state: "PE",
          segment: customer.segment,
          status: "ACTIVE",
          seller: null,
          erpSellerName: customer.seller.name,
          credit: {
            limitCents: 100_000,
            openCents: 0,
            overdueCents: 10000,
            availableCents: 90000,
          },
          overdueReceivables: [
            {
              erpId: 202,
              installment: "1/1",
              amountCents: 10000,
              dueDate: "2026-10-10",
              daysOverdue: 5,
            },
          ],
          newOrder: { allowed: true, reason: null },
          risk: {
            band: customer.band,
            mainReason: customer.mainReason,
            calculatedAt: customer.calculatedAt,
          },
        }),
      ),
    );
    const user = userEvent.setup();
    const router = renderAt(path);
    const link = within(await findTable()).getByRole("link", {
      name: /Instaladora Garanhuns/,
    });

    link.focus();
    await user.keyboard("{Enter}");

    expect(router.state.location.pathname).toBe(
      `/clientes-em-risco/${customer.customerId}`,
    );
    expect(await screen.findByText(customer.mainReason)).toBeVisible();
    expect(screen.getByText(/Calculado em 23\/11\/2026/)).toBeVisible();
    expect(screen.getByText(/02\/09\/2026/)).toBeVisible();
    expect(screen.getByText("1 título vencido")).toBeVisible();
    expect(screen.getByText("#1033")).toBeVisible();
    expect(screen.getByText("Recusado")).toBeVisible();
    expect(screen.getByRole("link", { name: "Novo pedido" })).toHaveAttribute(
      "href",
      `/pedidos/novo?clienteId=${customer.customerId}`,
    );
    expect(
      screen.getByRole("link", { name: "Subir documento na triagem" }),
    ).toHaveAttribute("href", "/triagem");
    await user.click(
      screen.getByRole("link", { name: /voltar.*clientes em risco/i }),
    );
    expect(router.state.location.pathname).toBe(path);
  });

  it("shows high and medium risks in the seller's portfolio without a portfolio selector", async () => {
    mockList("SELLER");
    renderAt(path);

    const table = await findTable();
    expect(within(table).getByText("Instaladora Garanhuns Ltda")).toBeVisible();
    expect(within(table).getByText("Materiais Seridó EIRELI")).toBeVisible();
    expect(
      screen.getByRole("region", { name: "Risco médio" }),
    ).toHaveTextContent("1");
    expect(
      screen.getByText(
        /Risco alto e médio de deixar de comprar na sua carteira/,
      ),
    ).toBeVisible();
    expect(
      screen.queryByRole("combobox", { name: "Carteira" }),
    ).not.toBeInTheDocument();
  });

  it("denies an administrator without fetching risk data", async () => {
    const requests = mockList("ADMIN");
    renderAt(path);

    expect(
      await screen.findByText("Você não tem acesso a esta página"),
    ).toBeVisible();
    expect(requests).toHaveLength(0);
  });
});

describe("churn risk contact and recovery", () => {
  it("updates the contacted counter and row after recording and undoing a contact", async () => {
    handleSession("MANAGER");
    const actions: string[] = [];
    let contact: typeof savedContact | null = null;
    const contactUrl = `${endpoint}/C0016/contacted`;
    server.use(
      http.get(endpoint, () =>
        HttpResponse.json({
          ...riskList,
          items: [{ ...riskItems[0], contact }, riskItems[1]],
        }),
      ),
      http.post(contactUrl, () => {
        actions.push("POST");
        contact = savedContact;
        return HttpResponse.json(contact);
      }),
      http.delete(contactUrl, () => {
        actions.push("DELETE");
        contact = null;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const user = userEvent.setup();
    renderAt(path);

    const row = within(await findTable()).getByRole("row", {
      name: /Instaladora Garanhuns/,
    });
    const counter = screen.getByRole("region", { name: "Já contatados" });
    expect(within(counter).getByText("0")).toBeVisible();
    expect(
      within(counter).getByText("de 2 clientes nesta semana"),
    ).toBeVisible();

    await user.click(
      within(row).getByRole("button", { name: "Vendedor já ligou" }),
    );
    expect(await within(row).findByText(/Contato registrado/i)).toBeVisible();
    expect(
      within(row).getByText(/26\/11\/2026.*Fernanda Cavalcanti/),
    ).toBeVisible();
    expect(within(counter).getByText("1")).toBeVisible();
    expect(
      within(row).queryByRole("button", { name: "Vendedor já ligou" }),
    ).not.toBeInTheDocument();

    await user.click(within(row).getByRole("button", { name: "Desfazer" }));
    expect(
      await within(row).findByRole("button", { name: "Vendedor já ligou" }),
    ).toBeVisible();
    expect(within(counter).getByText("0")).toBeVisible();
    expect(
      within(row).queryByText(/Contato registrado/i),
    ).not.toBeInTheDocument();
    expect(actions).toEqual(["POST", "DELETE"]);
  });

  it("recovers from a server error when the user retries", async () => {
    handleSession("MANAGER");
    let failed = true;
    server.use(
      http.get(endpoint, () =>
        failed ? problem(500) : HttpResponse.json(riskList),
      ),
    );
    renderAt(path);

    const retry = await screen.findByRole("button", {
      name: "Tentar novamente",
    });
    expect(screen.getByRole("alert")).toBeVisible();
    failed = false;
    await userEvent.setup().click(retry);
    expect(await findTable()).toBeVisible();
  });

  it("rechecks identity after a 401 and shows sign-in when the session expired", async () => {
    const { session } = handleSession("MANAGER");
    server.use(
      http.get(endpoint, () => {
        session.active = false;
        return unauthorized();
      }),
    );
    renderAt(path);

    expect(
      await screen.findByRole("heading", { name: signInHeading }),
    ).toBeVisible();
    expect(
      screen.queryByRole("table", { name: tableName }),
    ).not.toBeInTheDocument();
  });
});
