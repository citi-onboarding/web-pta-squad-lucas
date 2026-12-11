import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { riskList } from "@/features/churn-risk/__tests__/fixtures";
import { contracts } from "@/features/contracts/__tests__/fixtures";
import {
  cutoffRevenue,
  weeklyRevenue,
} from "@/features/dashboard/__tests__/fixtures";
import { overdueCustomersFixture } from "@/features/overdue-customers/__tests__/fixtures";
import { env } from "@/shared/lib/env/env";
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";

import {
  buildUser,
  handleIdentity,
  handleSession,
  problem,
  renderAt,
  signInHeading,
  unauthorized,
} from "./testing/router-harness";

const url = (path: string) =>
  new URL(`api/v1/${path}`, env.VITE_API_URL).toString();
const revenueUrl = url("dashboard/weekly-revenue");
const syncUrl = url("sync/status");
const syncStatus = {
  lastSuccessfulSyncAt: "2026-10-09T17:05:00.000Z",
  running: false,
  erpAvailable: true,
};
const brl = (cents: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" })
    .format(cents / 100)
    .replace(/\s+/g, " ");

function openDashboard(role = "MANAGER") {
  handleIdentity(() => HttpResponse.json(buildUser(role)));
  return renderDashboard();
}

function renderDashboard() {
  const client = createQueryClient();
  client.setDefaultOptions({
    queries: { ...client.getDefaultOptions().queries, retry: false },
  });
  return renderAt("/painel", client);
}

function mockDashboard(
  respond: (date: string | null) => Response = () =>
    HttpResponse.json(weeklyRevenue),
) {
  const requestedWeeks: (string | null)[] = [];
  server.use(
    http.get(url("churn-risk"), () => HttpResponse.json(riskList)),
    http.get(url("contracts"), () => HttpResponse.json([])),
    http.get(revenueUrl, ({ request }) => {
      const week = new URL(request.url).searchParams.get("weekStart");
      requestedWeeks.push(week);
      return respond(week);
    }),
    http.get(syncUrl, () => HttpResponse.json(syncStatus)),
    http.get(url("overdue-customers"), () =>
      HttpResponse.json(overdueCustomersFixture),
    ),
  );
  return requestedWeeks;
}

describe("weekly revenue on /painel", () => {
  it.each(["MANAGER", "FINANCE"])(
    "shows both weeks, variation and ordered breakdowns for %s",
    async (role) => {
      const requestedWeeks = mockDashboard();
      openDashboard(role);

      expect(await screen.findByText(brl(125050))).toBeVisible();
      expect(screen.getByText(brl(100040))).toBeVisible();
      expect(screen.getByText(/Semana atual · 05 out – 11 out/)).toBeVisible();
      expect(
        screen.getByText(/Semana anterior · 28 set – 04 out/),
      ).toBeVisible();
      expect(screen.getByText(/\+?25(?:[,.]0+)?\s*%/)).toBeVisible();
      expect(screen.getByText("Ana Lima")).toBeVisible();
      expect(screen.getByText("Sem carteira")).toBeVisible();
      expect(screen.getAllByText(/^60(?:[,.]0+)?\s*%$/).length).toBeGreaterThan(
        0,
      );
      const stateTable = screen.getByRole("table", { name: /estado/i });
      const rows = within(stateTable).getAllByRole("row");
      expect(within(rows[1]).getByText("AL")).toBeVisible();
      expect(within(rows[2]).getByText("PE")).toBeVisible();
      expect(requestedWeeks).toEqual([null]);
    },
  );

  it("shows zero totals, no comparison percentage, and empty breakdowns", async () => {
    mockDashboard(() =>
      HttpResponse.json({
        ...weeklyRevenue,
        totalCents: 0,
        previousWeekCents: 0,
        changePct: null,
        bySeller: [],
        byState: [],
      }),
    );
    openDashboard();

    expect(
      await screen.findByText("Sem faturamento nas duas semanas"),
    ).toBeVisible();
    expect(screen.getAllByText(brl(0)).length).toBeGreaterThanOrEqual(2);
    expect(screen.queryByText(/0\s*%/)).not.toBeInTheDocument();
    expect(screen.queryByText("Ana Lima")).not.toBeInTheDocument();
    expect(screen.queryByText("AL", { exact: true })).not.toBeInTheDocument();
    expect(
      screen.getByText("Sem faturamento por vendedor nesta semana."),
    ).toBeVisible();
    expect(
      screen.getByText("Sem faturamento por estado nesta semana."),
    ).toBeVisible();
  });

  it("loads and caches revenue by selected week across the ERP cutoff", async () => {
    const requestedWeeks = mockDashboard((week) =>
      HttpResponse.json(week ? cutoffRevenue : weeklyRevenue),
    );
    openDashboard();
    expect(await screen.findByText(brl(125050))).toBeVisible();

    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Semana anterior" }));
    expect(await screen.findByText("Bia Dias")).toBeVisible();
    expect(screen.getByText(brl(250000))).toBeVisible();
    expect(screen.getByText(/(?:-|−)20(?:[,.]0+)?\s*%/)).toBeVisible();
    expect(screen.getByText("Bia Dias")).toBeVisible();
    expect(screen.getByText("SE", { exact: true })).toBeVisible();
    expect(screen.queryByText("Ana Lima")).not.toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Voltar à semana atual" }),
    );
    expect(await screen.findByText(brl(125050))).toBeVisible();
    const input = screen.getByLabelText("Semana de referência");
    fireEvent.change(input, { target: { value: "2026-09-28" } });
    expect(await screen.findByText("Bia Dias")).toBeVisible();
    expect(requestedWeeks).toEqual([null, "2026-09-28"]);
  });

  it("refreshes revenue and the ERP timestamp on the same mounted dashboard", async () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
    try {
      let synced = false;
      const requests = mockDashboard(() =>
        HttpResponse.json(
          synced
            ? {
                ...weeklyRevenue,
                totalCents: 250100,
                changePct: 150,
              }
            : weeklyRevenue,
        ),
      );
      server.use(
        http.get(syncUrl, () =>
          HttpResponse.json({
            ...syncStatus,
            lastSuccessfulSyncAt: synced
              ? "2026-10-10T17:05:00.000Z"
              : syncStatus.lastSuccessfulSyncAt,
          }),
        ),
      );
      openDashboard();
      expect(await screen.findByText(brl(125050))).toBeVisible();
      expect(
        await screen.findByRole("button", {
          name: /ERP sincronizado em 09\/10\/2026/,
        }),
      ).toBeVisible();

      synced = true;
      await vi.advanceTimersByTimeAsync(60_000);
      expect(await screen.findByText(brl(250100))).toBeVisible();
      expect(
        await screen.findByRole("button", {
          name: /ERP sincronizado em 10\/10\/2026/,
        }),
      ).toBeVisible();
      expect(requests).toEqual([null, null]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("switches between sections with monthly evolution available", async () => {
    mockDashboard();
    openDashboard();
    const user = userEvent.setup();
    expect(await screen.findByText(brl(125050))).toBeVisible();

    await user.click(screen.getByRole("tab", { name: "Clientes em atraso" }));
    expect(
      await screen.findByRole("table", { name: "Clientes em atraso" }),
    ).toBeVisible();
    expect(screen.queryByText(brl(125050))).not.toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Evolução mensal" })).toBeEnabled();

    await user.click(screen.getByRole("tab", { name: "Semana" }));
    expect(await screen.findByText(brl(125050))).toBeVisible();
  });

  it.each([
    ["server error", () => problem(500)],
    [
      "invalid data",
      () => HttpResponse.json({ ...weeklyRevenue, totalCents: "125050" }),
    ],
  ] as const)("recovers from %s via retry", async (_case, failure) => {
    let healthy = false;
    mockDashboard(() =>
      healthy ? HttpResponse.json(weeklyRevenue) : failure(),
    );
    openDashboard();

    const retry = await screen.findByRole("button", {
      name: "Tentar novamente",
    });
    expect(
      screen.getAllByRole("alert").some((alert) => alert.textContent?.trim()),
    ).toBe(true);
    healthy = true;
    await userEvent.setup().click(retry);
    expect(await screen.findByText(brl(125050))).toBeVisible();
  });

  it("rechecks the session when weekly revenue returns 401", async () => {
    const { session, identityRequests } = handleSession("MANAGER");
    const requests = mockDashboard(() => {
      session.active = false;
      return unauthorized();
    });
    renderDashboard();

    expect(
      await screen.findByRole("heading", { name: signInHeading }),
    ).toBeVisible();
    expect(requests).toEqual([null]);
    expect(identityRequests.length).toBeGreaterThanOrEqual(2);
  });

  it.each(["SELLER", "ADMIN"])(
    "denies %s without fetching weekly revenue",
    async (role) => {
      const requests = mockDashboard();
      openDashboard(role);

      expect(
        await screen.findByText("Você não tem acesso a esta página"),
      ).toBeVisible();
      await waitFor(() => expect(requests).toHaveLength(0));
    },
  );
});

function pendingCell(name: string) {
  const panel = screen.getByRole("region", { name: "Pendências operacionais" });
  return within(panel).getByText(name, { selector: "dt", exact: true })
    .parentElement!;
}

const banner = () =>
  screen.queryByRole("region", { name: "Avisos que pedem ação" });
const comparison = () =>
  screen.findByRole("region", { name: "Faturamento semanal" });

describe("weekly dashboard visual refinement", () => {
  it.each([
    [weeklyRevenue, "+25%", "text-success", "+ R$ 250,10"],
    [cutoffRevenue, "−20%", "text-danger", "− R$ 500,00"],
  ] as const)(
    "shows a signed comparison and the previous-week total",
    async (revenue, percent, tone, difference) => {
      mockDashboard(() => HttpResponse.json(revenue));
      openDashboard();
      const card = within(await comparison());
      expect(card.getByText(brl(revenue.totalCents))).toBeVisible();
      expect(card.getByText(brl(revenue.previousWeekCents))).toBeVisible();
      expect(card.getByText(percent).closest("p")).toHaveClass(tone);
      expect(card.getByText("em relação à semana anterior")).toBeVisible();
      expect(card.getByText("Diferença")).toBeVisible();
      expect(card.getByText(difference)).toBeVisible();
      expect(card.queryByText(/semana em andamento/i)).not.toBeInTheDocument();
    },
  );

  it.each([
    [
      { totalCents: 125050, previousWeekCents: 125050, changePct: 0 },
      "Sem variação em relação à semana anterior",
    ],
    [
      { totalCents: 125050, previousWeekCents: 0, changePct: null },
      "Semana anterior sem faturamento",
    ],
    [
      { totalCents: 0, previousWeekCents: 0, changePct: null },
      "Sem faturamento nas duas semanas",
    ],
  ] as const)("shows the comparison note for %j", async (totals, note) => {
    mockDashboard(() => HttpResponse.json({ ...weeklyRevenue, ...totals }));
    openDashboard();
    const card = within(await comparison());
    expect(card.getByText(note)).toBeVisible();
    expect(card.queryByText(/\d%/)).not.toBeInTheDocument();
  });

  it("keeps the overdue total independent of the selected revenue week", async () => {
    mockDashboard((week) =>
      HttpResponse.json(week ? cutoffRevenue : weeklyRevenue),
    );
    openDashboard();
    await comparison();
    const overdue = within(pendingCell("Clientes em atraso"));
    expect(await overdue.findByText("3")).toBeVisible();
    expect(
      overdue.getByText(brl(3375130) + " em títulos vencidos"),
    ).toBeVisible();

    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Semana anterior" }));
    expect(await screen.findByText("Bia Dias")).toBeVisible();
    expect(
      within(pendingCell("Clientes em atraso")).getByText("3"),
    ).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Voltar à semana atual" }),
    ).toBeVisible();
  });

  it("shows explicit zero overdue totals", async () => {
    mockDashboard();
    server.use(
      http.get(url("overdue-customers"), () =>
        HttpResponse.json({ sellers: [], items: [] }),
      ),
    );
    openDashboard();
    await comparison();
    const overdue = within(pendingCell("Clientes em atraso"));
    expect(await overdue.findByText("0")).toBeVisible();
    expect(overdue.getByText(brl(0) + " em títulos vencidos")).toBeVisible();
  });

  it("shows overdue totals as loading while displaying the available revenue", async () => {
    mockDashboard();
    server.use(
      http.get(url("overdue-customers"), () => new Promise<Response>(() => {})),
    );
    openDashboard();
    await comparison();
    const overdue = within(pendingCell("Clientes em atraso"));
    expect(overdue.getByText("Carregando…")).toBeVisible();
    expect(overdue.getByText("—")).toBeVisible();
    expect(overdue.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getByText(brl(125050))).toBeVisible();
  });

  it("shows an unavailable overdue total and retries from the overdue tab", async () => {
    mockDashboard();
    server.use(http.get(url("overdue-customers"), () => problem(500)));
    openDashboard();
    await comparison();
    const overdue = within(pendingCell("Clientes em atraso"));
    expect(await overdue.findByText("Indisponível no momento")).toBeVisible();
    expect(overdue.getByText("—")).toBeVisible();
    expect(overdue.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getByText(brl(125050))).toBeVisible();

    await userEvent
      .setup()
      .click(screen.getByRole("tab", { name: "Clientes em atraso" }));
    const retry = await screen.findByRole("button", {
      name: "Tentar novamente",
    });
    server.use(
      http.get(url("overdue-customers"), () =>
        HttpResponse.json(overdueCustomersFixture),
      ),
    );
    await userEvent.setup().click(retry);
    expect(
      await screen.findByRole("table", { name: "Clientes em atraso" }),
    ).toBeVisible();
  });

  it("shows notices in both tabs and opens contracts without a filter", async () => {
    mockDashboard();
    server.use(http.get(url("contracts"), () => HttpResponse.json(contracts)));
    const router = openDashboard();
    const notice = await screen.findByRole("region", {
      name: "Avisos que pedem ação",
    });
    expect(notice).toHaveTextContent("3 avisos pedem ação");
    expect(notice).toHaveTextContent("3 contratos para avisar");
    const tabs = screen.getByRole("tablist");
    expect(
      notice.compareDocumentPosition(tabs) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    const pending = within(pendingCell("Contratos para avisar"));
    expect(
      pending.getByText("2 até 24/11 e 1 com prazo vencido"),
    ).toBeVisible();
    expect(
      pending.getByRole("link", { name: /Ver contratos/ }),
    ).toHaveAttribute("href", "/contratos");
    await userEvent
      .setup()
      .click(screen.getByRole("tab", { name: "Clientes em atraso" }));
    expect(banner()).toBeVisible();
    await userEvent
      .setup()
      .click(within(notice).getByRole("link", { name: /Ver contratos/ }));
    expect(router.state.location.pathname).toBe("/contratos");
    expect(router.state.location.search).toBe("");
  });

  it("uses singular wording for one pending contract", async () => {
    mockDashboard();
    const overdue = contracts.filter(
      (contract) => contract.status.kind === "NOTICE_OVERDUE",
    );
    server.use(http.get(url("contracts"), () => HttpResponse.json(overdue)));
    openDashboard();
    const notice = await screen.findByRole("region", {
      name: "Avisos que pedem ação",
    });
    expect(notice).toHaveTextContent("1 aviso pede ação");
    expect(notice).toHaveTextContent("1 contrato para avisar");
  });

  it.each([
    {
      name: "none",
      role: "MANAGER",
      response: () => HttpResponse.json([]),
      detail: "Nenhum aviso pendente",
    },
    {
      name: "loading",
      role: "MANAGER",
      response: () => new Promise<Response>(() => {}),
      detail: "Carregando…",
    },
    {
      name: "failed",
      role: "MANAGER",
      response: () => problem(500),
      detail: "Indisponível no momento",
    },
  ])(
    "hides the notice when contracts are $name",
    async ({ role, response, detail }) => {
      mockDashboard();
      server.use(http.get(url("contracts"), response));
      openDashboard(role);
      await comparison();
      const notices = within(pendingCell("Contratos para avisar"));
      expect(await notices.findByText(detail)).toBeVisible();
      expect(banner()).not.toBeInTheDocument();
    },
  );

  it("omits the contracts card and skips fetching contracts for FINANCE", async () => {
    let contractRequests = 0;
    mockDashboard();
    server.use(
      http.get(url("contracts"), () => {
        contractRequests += 1;
        return problem(403);
      }),
    );
    openDashboard("FINANCE");
    await comparison();
    const panel = screen.getByRole("region", {
      name: "Pendências operacionais",
    });
    expect(
      within(panel).queryByText("Contratos para avisar"),
    ).not.toBeInTheDocument();
    expect(banner()).not.toBeInTheDocument();
    expect(contractRequests).toBe(0);
  });

  it.each([
    { role: "MANAGER" as const, linkName: /Ver pedidos/, href: "/pedidos" },
    {
      role: "FINANCE" as const,
      linkName: /Ver fila do financeiro/,
      href: "/financeiro/fila",
    },
  ])(
    "shows pending finance orders in the card and top banner for $role",
    async ({ role, linkName, href }) => {
      mockDashboard();
      server.use(
        http.get(url("contracts"), () => HttpResponse.json([])),
        http.get(url("orders/mine"), () =>
          HttpResponse.json({
            orders: [
              {
                id: "10000000-0000-4000-8000-000000000011",
                status: "AWAITING_FINANCE",
                erpOrderNumber: null,
                totalCents: 2000000,
                createdAt: "2026-12-10T10:00:00.000Z",
                updatedAt: "2026-12-10T10:00:00.000Z",
                customer: {
                  id: "20000000-0000-4000-8000-000000000001",
                  erpId: "C0001",
                  name: "Comercial Aliança Ltda",
                },
                seller: {
                  id: "30000000-0000-4000-8000-000000000001",
                  name: "Marcos Viana",
                },
              },
              {
                id: "10000000-0000-4000-8000-000000000012",
                status: "AWAITING_FINANCE",
                erpOrderNumber: null,
                totalCents: 2458200,
                createdAt: "2026-12-10T11:00:00.000Z",
                updatedAt: "2026-12-10T11:00:00.000Z",
                customer: {
                  id: "20000000-0000-4000-8000-000000000002",
                  erpId: "C0002",
                  name: "Comercial Arcoverde Ltda",
                },
                seller: {
                  id: "30000000-0000-4000-8000-000000000002",
                  name: "Carla Menezes",
                },
              },
            ],
            nextCursor: null,
          }),
        ),
      );
      openDashboard(role);
      await comparison();
      const orders = within(pendingCell("Pedidos no financeiro"));
      expect(await orders.findByText("2", { exact: true })).toBeVisible();
      expect(
        orders.getByText(/R\$\s*44\.582,00 aguardando decisão/),
      ).toBeVisible();
      expect(orders.getByRole("link", { name: linkName })).toHaveAttribute(
        "href",
        href,
      );
      const alert = banner();
      expect(alert).toBeInTheDocument();
      expect(alert).toHaveTextContent(/2 pedidos parados no financeiro/);
    },
  );

  it("shows the current risk total and both bands with a link to the list", async () => {
    mockDashboard();
    openDashboard();
    const risk = within(
      await screen.findByRole("region", { name: "Clientes em risco" }),
    );
    expect(await risk.findByText("2", { exact: true })).toBeVisible();
    const [high, medium] = risk.getAllByRole("listitem");
    expect(high).toHaveTextContent("1 risco alto");
    expect(medium).toHaveTextContent("1 risco médio");
    expect(risk.getByRole("link", { name: "Ver clientes" })).toHaveAttribute(
      "href",
      "/clientes-em-risco",
    );
  });

  it("shows zero when the risk API returns an empty list", async () => {
    mockDashboard();
    server.use(
      http.get(url("churn-risk"), () =>
        HttpResponse.json({ ...riskList, items: [] }),
      ),
    );
    openDashboard();
    const risk = within(
      await screen.findByRole("region", { name: "Clientes em risco" }),
    );
    expect(
      await risk.findByText("0", { exact: true, selector: "span" }),
    ).toBeVisible();
    const [high, medium] = risk.getAllByRole("listitem");
    expect(high).toHaveTextContent("0 risco alto");
    expect(medium).toHaveTextContent("0 risco médio");
  });

  it("keeps the risk link on error and highlights actionable pending cells", async () => {
    mockDashboard();
    server.use(
      http.get(url("churn-risk"), () => problem(500)),
      http.get(url("orders/mine"), () => problem(500)),
    );
    openDashboard();
    const risk = within(
      await screen.findByRole("region", { name: "Clientes em risco" }),
    );
    expect(
      await risk.findByText("Classificação indisponível no momento"),
    ).toBeVisible();
    expect(risk.queryByRole("list")).not.toBeInTheDocument();
    expect(risk.getByRole("link", { name: "Ver clientes" })).toHaveAttribute(
      "href",
      "/clientes-em-risco",
    );
    const orders = pendingCell("Pedidos no financeiro");
    expect(await within(orders).findByText("—")).toBeVisible();
    expect(within(orders).getByText("Indisponível no momento")).toBeVisible();
    expect(orders.className).not.toMatch(/hover:/);
    expect(within(orders).queryByRole("link")).not.toBeInTheDocument();
    const overdue = pendingCell("Clientes em atraso");
    const shortcut = await within(overdue).findByRole("button", {
      name: /Ver clientes em atraso/,
    });
    expect(overdue).toHaveClass("hover:bg-surface-hover");
    await userEvent.setup().click(shortcut);
    expect(
      screen.getByRole("tab", { name: "Clientes em atraso" }),
    ).toHaveAttribute("aria-selected", "true");
  });
});

describe("weekly dashboard greeting", () => {
  it.each([
    ["Fernanda Cavalcanti", "Olá, Fernanda"],
    ["Lucas Moura", "Olá, Lucas"],
    ["Andrea Costa", "Olá, Andrea"],
  ])("greets %s without a gendered form", async (name, greeting) => {
    mockDashboard();
    handleIdentity(() => HttpResponse.json({ ...buildUser("MANAGER"), name }));
    renderDashboard();

    expect(await screen.findByText(greeting)).toBeInTheDocument();
    expect(screen.queryByText(/Bem-vind/)).not.toBeInTheDocument();
  });
});

describe("weekly dashboard review fixes", () => {
  const sellerCard = (name: string) => {
    const card = screen.getByText(name).closest("li");
    expect(card, `card of ${name}`).not.toBeNull();
    return within(card as HTMLElement);
  };

  it("shows each seller's revenue with cents and its share", async () => {
    mockDashboard(() =>
      HttpResponse.json({
        ...weeklyRevenue,
        bySeller: [...weeklyRevenue.bySeller].reverse(),
        byState: [
          ...weeklyRevenue.byState,
          { state: "ZZ", revenueCents: 0, sharePct: 0 },
        ],
      }),
    );
    openDashboard();
    await screen.findByText(brl(125050));

    expect(sellerCard("Ana Lima").getByText(brl(75030))).toBeVisible();
    expect(
      sellerCard("Ana Lima").getByText(/^60(?:[,.]0+)?\s*%$/),
    ).toBeVisible();
    expect(sellerCard("Sem carteira").getByText(brl(50020))).toBeVisible();
    expect(
      sellerCard("Sem carteira").getByText(/^40(?:[,.]0+)?\s*%$/),
    ).toBeVisible();
    const sellers = within(
      screen.getByRole("region", { name: "Faturamento por vendedor" }),
    );
    expect(sellers.getByText("2 vendedores")).toBeVisible();
    expect(sellers.getByText("Vendedor", { exact: true })).toBeVisible();
    const [leader, runnerUp] = sellers.getAllByRole("listitem");
    expect(leader).toHaveTextContent("Ana Lima");
    expect(runnerUp).toHaveTextContent("Sem carteira");
    expect(leader?.querySelector(".bg-brand-amber")).toHaveStyle({
      width: "100%",
    });
    expect(runnerUp?.querySelector(".bg-bar")).toHaveStyle({
      width: (100 * 50020) / 75030 + "%",
    });

    const states = within(
      screen.getByRole("table", { name: "Faturamento por estado" }),
    );
    expect(states.getByText("Pernambuco")).toBeVisible();
    expect(states.getByText("PE")).toBeVisible();
    expect(states.getByText("ZZ")).toBeVisible();
  });

  it("requests the Monday of a chosen date", async () => {
    const requestedWeeks = mockDashboard((week) =>
      HttpResponse.json(week ? cutoffRevenue : weeklyRevenue),
    );
    openDashboard();
    await screen.findByText(brl(125050));

    expect(
      screen.getByRole("button", { name: /Escolher a semana.*05 out.*11 out/ }),
    ).toBeVisible();
    fireEvent.change(screen.getByLabelText("Semana de referência"), {
      target: { value: "2026-09-30" },
    });

    expect(await screen.findByText("Bia Dias")).toBeVisible();
    expect(requestedWeeks).toEqual([null, "2026-09-28"]);
  });

  it("offers no week after the current week", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-10-09T02:30:00.000Z"));
    try {
      mockDashboard();
      openDashboard();
      await screen.findByText(brl(125050));

      expect(
        screen.getByRole("button", { name: "Próxima semana" }),
      ).toBeDisabled();
      // 02:30 UTC is still 08/10 in America/Recife.
      expect(screen.getByLabelText("Semana de referência")).toHaveAttribute(
        "max",
        "2026-10-08",
      );
    } finally {
      vi.useRealTimers();
    }
  });
});
