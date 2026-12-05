import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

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
  renderAt("/painel", client);
}

function mockDashboard(
  respond: (date: string | null) => Response = () =>
    HttpResponse.json(weeklyRevenue),
) {
  const requestedWeeks: (string | null)[] = [];
  server.use(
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
      expect(screen.getByText(/05\/10\s+a\s+11\/10/)).toBeVisible();
      expect(screen.getByText(/28\/09\s+a\s+04\/10/)).toBeVisible();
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
      await screen.findByText(/sem semana anterior para comparar/i),
    ).toBeVisible();
    expect(screen.getAllByText(brl(0)).length).toBeGreaterThanOrEqual(2);
    expect(screen.queryByText(/0\s*%/)).not.toBeInTheDocument();
    expect(screen.queryByText("Ana Lima")).not.toBeInTheDocument();
    expect(screen.queryByText("AL", { exact: true })).not.toBeInTheDocument();
    expect(
      screen.getAllByText(
        /(?:sem|nenhum[ao]?)\s+.*(?:faturamento|dado|registro|título)/i,
      ).length,
    ).toBeGreaterThanOrEqual(2);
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

    await user.click(screen.getByRole("button", { name: "Semana atual" }));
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
        await screen.findByText(/ERP sincronizado em 09\/10\/2026/),
      ).toBeVisible();

      synced = true;
      await vi.advanceTimersByTimeAsync(60_000);
      expect(await screen.findByText(brl(250100))).toBeVisible();
      expect(
        await screen.findByText(/ERP sincronizado em 10\/10\/2026/),
      ).toBeVisible();
      expect(requests).toEqual([null, null]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("switches between sections and keeps monthly evolution unavailable", async () => {
    mockDashboard();
    openDashboard();
    const user = userEvent.setup();
    expect(await screen.findByText(brl(125050))).toBeVisible();

    await user.click(screen.getByRole("tab", { name: "Clientes em atraso" }));
    expect(
      await screen.findByRole("table", { name: "Clientes em atraso" }),
    ).toBeVisible();
    expect(screen.queryByText(brl(125050))).not.toBeInTheDocument();
    expect(
      screen.getByRole("tab", { name: /Evolução mensal.*Em breve/i }),
    ).toBeDisabled();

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

describe("weekly dashboard visual refinement", () => {
  it("uses prototype comparison wording and retains the previous-week total", async () => {
    mockDashboard(() => HttpResponse.json(cutoffRevenue));
    openDashboard();

    const card = await screen.findByRole("region", {
      name: "Faturamento da semana",
    });
    expect(
      within(card).getByText(/[-−]20(?:,0)?% vs semana anterior/),
    ).toBeVisible();
    expect(within(card).getByText(brl(250000))).toBeVisible();
    expect(within(card).getByText(/28\/09 a 04\/10/)).toBeVisible();
    expect(within(card).getByText(/21\/09 a 27\/09/)).toBeVisible();
  });

  it("shows current overdue totals below sellers and above states", async () => {
    mockDashboard();
    openDashboard();

    const card = await screen.findByRole("region", {
      name: "Clientes em atraso",
    });
    expect(await within(card).findByText("3")).toBeVisible();
    expect(
      within(card).getByText(`${brl(3375130)} em títulos vencidos`),
    ).toBeVisible();
    const sellers = screen.getByRole("region", {
      name: "Faturamento por vendedor",
    });
    const states = screen.getByRole("table", {
      name: "Faturamento por estado",
    });
    expect(
      sellers.compareDocumentPosition(card) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      card.compareDocumentPosition(states) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("shows explicit zero overdue totals", async () => {
    mockDashboard();
    server.use(
      http.get(url("overdue-customers"), () =>
        HttpResponse.json({ sellers: [], items: [] }),
      ),
    );
    openDashboard();

    const card = await screen.findByRole("region", {
      name: "Clientes em atraso",
    });
    expect(await within(card).findByText("0")).toBeVisible();
    expect(
      within(card).getByText(`${brl(0)} em títulos vencidos`),
    ).toBeVisible();
  });

  it("recovers overdue totals independently after retry", async () => {
    mockDashboard();
    let healthy = false;
    server.use(
      http.get(url("overdue-customers"), () =>
        healthy ? HttpResponse.json(overdueCustomersFixture) : problem(500),
      ),
    );
    openDashboard();

    const card = await screen.findByRole("region", {
      name: "Clientes em atraso",
    });
    const retry = await within(card).findByRole("button", {
      name: "Tentar novamente",
    });
    expect(within(card).getByRole("alert")).toBeVisible();
    healthy = true;
    await userEvent.setup().click(retry);
    expect(await within(card).findByText("3")).toBeVisible();
    expect(screen.getByText(brl(125050))).toBeVisible();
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
    mockDashboard();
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
  });

  it("requests the Monday of a chosen date", async () => {
    const requestedWeeks = mockDashboard((week) =>
      HttpResponse.json(week ? cutoffRevenue : weeklyRevenue),
    );
    openDashboard();
    await screen.findByText(brl(125050));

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
