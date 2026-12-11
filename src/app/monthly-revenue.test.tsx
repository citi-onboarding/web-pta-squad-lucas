import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { weeklyRevenue } from "@/features/dashboard/__tests__/fixtures";
import { env } from "@/shared/lib/env/env";
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";

import {
  buildUser,
  handleIdentity,
  problem,
  renderAt,
} from "./testing/router-harness";

const url = (path: string) =>
  new URL(`api/v1/${path}`, env.VITE_API_URL).toString();
const monthlyUrl = url("dashboard/monthly-revenue");
const totals: Record<string, number> = {
  "2025-01": 100_000_000,
  "2025-12": 250_000_000,
  "2026-01": 120_000_000,
  "2026-09": 90_000_000,
  "2026-10": 160_000_000,
  "2026-12": 40_000_000,
};
const months = [2025, 2026].flatMap((year) =>
  Array.from({ length: 12 }, (_, index) => {
    const month = `${year}-${String(index + 1).padStart(2, "0")}`;
    return { month, totalCents: totals[month] ?? 0 };
  }),
);
const october = {
  month: "2026-10",
  totalCents: 160_000_000,
  previousYearTotalCents: 100_000_000,
  changePct: 60,
  bySeller: [
    {
      sellerId: "vendor-1",
      sellerName: "Vera Dias",
      revenueCents: 160_000_000,
      sharePct: 100,
    },
  ],
  categoryBreakdown: {
    source: "PORTAL_ORDER_ITEMS",
    coverage: "PARTIAL",
    items: [{ category: "Cabos", amountCents: 45_000_025 }],
  },
};
const december = {
  ...october,
  month: "2026-12",
  totalCents: 40_000_000,
  previousYearTotalCents: 250_000_000,
  changePct: -84,
  bySeller: [
    {
      sellerId: null,
      sellerName: "Sem carteira",
      revenueCents: 40_000_000,
      sharePct: 100,
    },
  ],
  categoryBreakdown: {
    source: "PORTAL_ORDER_ITEMS",
    coverage: "UNAVAILABLE",
    items: [],
  },
};

function openDashboard(role: "MANAGER" | "FINANCE" | "SELLER" = "MANAGER") {
  handleIdentity(() => HttpResponse.json(buildUser(role)));
  server.use(
    http.get(url("dashboard/weekly-revenue"), () =>
      HttpResponse.json(weeklyRevenue),
    ),
    http.get(url("churn-risk"), () => problem(503)),
    http.get(url("contracts"), () => HttpResponse.json([])),
    http.get(url("overdue-customers"), () =>
      HttpResponse.json({ sellers: [], items: [] }),
    ),
    http.get(url("sync/status"), () =>
      HttpResponse.json({
        lastSuccessfulSyncAt: "2026-12-09T17:05:00.000Z",
        running: false,
        erpAvailable: true,
      }),
    ),
  );
  const client = createQueryClient();
  client.setDefaultOptions({
    queries: { ...client.getDefaultOptions().queries, retry: false },
  });
  renderAt("/painel", client);
}

async function openMonthly(role: "MANAGER" | "FINANCE" = "MANAGER") {
  openDashboard(role);
  const user = userEvent.setup();
  const tab = await screen.findByRole("tab", { name: /Evolução mensal/ });
  expect(tab).toBeEnabled();
  await user.click(tab);
  return {
    user,
    panel: within(
      await screen.findByRole("tabpanel", { name: /Evolução mensal/ }),
    ),
  };
}

describe("monthly revenue on /painel", () => {
  it.each(["MANAGER", "FINANCE"] as const)(
    "shows chronological bars and summary cards for %s",
    async (role) => {
      server.use(http.get(monthlyUrl, () => HttpResponse.json({ months })));
      const { panel } = await openMonthly(role);
      const chart = within(
        await panel.findByRole("region", { name: /Faturamento mensal/ }),
      );
      const bars = chart.getAllByRole("button");
      expect(bars).toHaveLength(24);
      expect(bars[0]).toHaveAccessibleName(/jan.*2025.*R\$\s*1\.000\.000,00/i);
      expect(bars[1]).toHaveAccessibleName(/fev.*2025.*R\$\s*0,00/i);
      expect(bars.at(-1)).toHaveAccessibleName(/dez.*2026.*R\$\s*400\.000,00/i);
      expect(panel.getByText("Faturamento em 2025")).toBeVisible();
      expect(panel.getByText(/jan a dez de 2026/i)).toBeVisible();
      expect(panel.getByText(/\+270(?:[,.]0+)?\s*%.*jan a nov/i)).toBeVisible();
      expect(panel.getByText("Melhor mês", { exact: true })).toBeVisible();
      expect(panel.getByText(/dez\/2025/i)).toBeVisible();
    },
  );

  it("protects the tab from a seller and makes no monthly request", async () => {
    let requests = 0;
    server.use(
      http.get(monthlyUrl, () => {
        requests += 1;
        return HttpResponse.json({ months });
      }),
    );
    openDashboard("SELLER");
    expect(
      await screen.findByText("Você não tem acesso a esta página"),
    ).toBeVisible();
    expect(
      screen.queryByRole("tab", { name: /Evolução mensal/ }),
    ).not.toBeInTheDocument();
    expect(requests).toBe(0);
  });

  it("opens a dedicated month page with a back link and explains partial category coverage", async () => {
    const requested: string[] = [];
    server.use(
      http.get(monthlyUrl, () => HttpResponse.json({ months })),
      http.get(`${monthlyUrl}/:month`, ({ params }) => {
        requested.push(String(params.month));
        return HttpResponse.json(october);
      }),
    );
    const { user, panel } = await openMonthly();
    const bar = await panel.findByRole("button", {
      name: /out.*2026.*R\$\s*1\.600\.000,00/i,
    });
    expect(requested).toEqual([]);
    bar.focus();
    await user.keyboard("{Enter}");

    const seller = within(
      await screen.findByRole("region", { name: /Faturamento por vendedor/i }),
    );
    const categories = within(
      screen.getByRole("region", { name: /Por categoria/i }),
    );
    expect(seller.getByText("Vera Dias")).toBeVisible();
    expect(seller.getByText(/R\$\s*1\.600\.000,00/)).toBeVisible();
    expect(screen.getByText("Mesmo mês em 2025")).toBeVisible();
    expect(screen.getByText(/R\$\s*1\.000\.000,00/)).toBeVisible();
    expect(screen.getByText(/\+60(?:[,.]0+)?\s*%/)).toBeVisible();
    expect(categories.getByText("Cabos")).toBeVisible();
    expect(categories.getByText(/R\$\s*450\.000,25/)).toBeVisible();
    expect(categories.getByText(/itens dos pedidos.*portal/i)).toBeVisible();
    expect(categories.getByText(/cobertura parcial/i)).toBeVisible();
    expect(requested).toEqual(["2026-10"]);

    await user.click(
      screen.getByRole("link", { name: /Voltar para evolução mensal/i }),
    );
    const returnedPanel = within(
      await screen.findByRole("tabpanel", { name: /Evolução mensal/ }),
    );
    expect(
      await returnedPanel.findByRole("region", { name: /Faturamento mensal/ }),
    ).toBeVisible();
  });

  it("blocks direct access to the month detail route for sellers", async () => {
    handleIdentity(() => HttpResponse.json(buildUser("SELLER")));
    const client = createQueryClient();
    client.setDefaultOptions({
      queries: { ...client.getDefaultOptions().queries, retry: false },
    });
    renderAt("/painel/evolucao/2026-10", client);
    expect(
      await screen.findByText("Você não tem acesso a esta página"),
    ).toBeVisible();
  });

  it("retries the series and does not show a chart with fabricated values", async () => {
    server.use(http.get(monthlyUrl, () => problem(500)));
    const { user, panel } = await openMonthly();
    const retry = await panel.findByRole("button", {
      name: "Tentar novamente",
    });
    expect(
      panel.queryByRole("region", { name: /Faturamento mensal/ }),
    ).not.toBeInTheDocument();
    server.use(http.get(monthlyUrl, () => HttpResponse.json({ months })));
    await user.click(retry);
    expect(
      await panel.findByRole("region", { name: /Faturamento mensal/ }),
    ).toBeVisible();
  });

  it("retries the new selection and reports unavailable categories without hiding revenue", async () => {
    let failDecember = true;
    const requested: string[] = [];
    server.use(
      http.get(monthlyUrl, () => HttpResponse.json({ months })),
      http.get(`${monthlyUrl}/:month`, ({ params }) => {
        requested.push(String(params.month));
        if (params.month === "2026-10") return HttpResponse.json(october);
        return failDecember ? problem(500) : HttpResponse.json(december);
      }),
    );
    const { user, panel } = await openMonthly();
    await user.click(
      await panel.findByRole("button", { name: /out.*2026.*R\$/i }),
    );
    expect(await screen.findByText("Vera Dias")).toBeVisible();

    await user.click(
      screen.getByRole("link", { name: /Voltar para evolução mensal/i }),
    );
    const returnedPanel = within(
      await screen.findByRole("tabpanel", { name: /Evolução mensal/ }),
    );
    await user.click(
      await returnedPanel.findByRole("button", { name: /dez.*2026.*R\$/i }),
    );
    const retry = await screen.findByRole("button", {
      name: "Tentar novamente",
    });
    expect(screen.queryByText("Vera Dias")).not.toBeInTheDocument();
    failDecember = false;
    await user.click(retry);

    expect(await screen.findByText("Sem carteira")).toBeVisible();
    expect(
      screen.getByText(/itens de pedidos.*disponíveis|nenhum item de pedido/i),
    ).toBeVisible();
    expect(
      within(
        screen.getByRole("region", { name: /Faturamento por vendedor/i }),
      ).getByText(/R\$\s*400\.000,00/),
    ).toBeVisible();
    expect(requested).toEqual(["2026-10", "2026-12", "2026-12"]);
  });
});
