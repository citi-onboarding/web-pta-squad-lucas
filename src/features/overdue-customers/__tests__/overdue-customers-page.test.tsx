import {
  onlineManager,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
import { afterEach, describe, expect, it } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { server } from "@/shared/testing/msw/server";

import { OverdueCustomersPage } from "../components/overdue-customers-page";
import { overdueCustomersFixture } from "./fixtures";

const url = "http://localhost:3001/api/v1/overdue-customers";
const serverReason =
  "O servidor não conseguiu responder corretamente. Tente novamente em instantes.";

function renderPage(onUnauthorized: () => void = () => undefined) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const client = createApiClient({ baseUrl: "http://localhost:3001" });

  return render(
    <QueryClientProvider client={queryClient}>
      <OverdueCustomersPage client={client} onUnauthorized={onUnauthorized} />
    </QueryClientProvider>,
  );
}

function serve(body: unknown = overdueCustomersFixture) {
  server.use(http.get(url, () => HttpResponse.json(body as never)));
}

describe("overdue customers page", () => {
  afterEach(() => onlineManager.setOnline(true));

  it("renders summary KPI cards and overdue customers ordered by longest delay", async () => {
    serve();
    renderPage();

    const table = await screen.findByRole("table", {
      name: /Clientes em atraso/i,
    });

    // Summary indicators: 3 overdue customers across 3 portfolios, total R$ 33.751,30, max 30 dias
    expect(screen.getByText("em 3 carteiras")).toBeInTheDocument();
    expect(screen.getByText(/33\.751,30/)).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Clientes com títulos vencidos" }),
    ).toBeInTheDocument();

    for (const header of [
      "Cliente",
      "Vendedor",
      "Valor vencido",
      "Maior atraso",
    ]) {
      expect(
        within(table).getByRole("columnheader", { name: header }),
      ).toBeInTheDocument();
    }

    const rows = within(table).getAllByRole("row").slice(1);
    expect(rows[0]).toHaveTextContent("Comercial Sobral S.A.");
    expect(rows[0]).toHaveTextContent("C0071");
    expect(rows[0]).toHaveTextContent("Rodrigo Albuquerque");
    expect(rows[0]).toHaveTextContent(/14\.399,82/);
    expect(rows[0]).toHaveTextContent("30 dias");

    expect(rows[1]).toHaveTextContent("Elétrica Arcoverde ME");
    expect(rows[1]).toHaveTextContent("29 dias");

    expect(rows[2]).toHaveTextContent("Instaladora Surubim S.A.");
    expect(rows[2]).toHaveTextContent("28 dias");
  });

  it("expands and collapses individual overdue receivables when clicking a customer row", async () => {
    serve();
    renderPage();
    const user = userEvent.setup();

    const toggleButton = await screen.findByRole("button", {
      name: /Comercial Sobral S\.A\./i,
    });
    expect(toggleButton).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("901442")).not.toBeInTheDocument();

    await user.click(toggleButton);

    expect(toggleButton).toHaveAttribute("aria-expanded", "true");
    const detailTable = screen.getByRole("table", {
      name: /Títulos vencidos de Comercial Sobral S\.A\./i,
    });
    for (const header of ["Título", "Vencimento", "Atraso", "Valor"]) {
      expect(
        within(detailTable).getByRole("columnheader", { name: header }),
      ).toBeInTheDocument();
    }
    expect(within(detailTable).getByText(/901442/)).toBeInTheDocument();
    expect(within(detailTable).getAllByText(/\(2\/3\)/)).toHaveLength(2);
    expect(within(detailTable).getByText("20/10/2026")).toBeInTheDocument();
    expect(within(detailTable).getByText("30 dias")).toBeInTheDocument();
    expect(within(detailTable).getByText(/11\.070,22/)).toBeInTheDocument();

    expect(within(detailTable).getByText(/901566/)).toBeInTheDocument();
    expect(within(detailTable).getByText("01/11/2026")).toBeInTheDocument();
    expect(within(detailTable).getByText("18 dias")).toBeInTheDocument();
    expect(within(detailTable).getByText(/3\.329,60/)).toBeInTheDocument();

    await user.click(toggleButton);
    expect(toggleButton).toHaveAttribute("aria-expanded", "false");
    expect(
      screen.queryByRole("table", {
        name: /Títulos vencidos de Comercial Sobral S\.A\./i,
      }),
    ).not.toBeInTheDocument();
  });

  it("requests filtered portfolio when selecting a seller in the dropdown", async () => {
    const requestedSellerIds: Array<string | null> = [];
    server.use(
      http.get(url, ({ request }) => {
        const parsed = new URL(request.url);
        const sellerId = parsed.searchParams.get("sellerId");
        requestedSellerIds.push(sellerId);

        const filteredItems = sellerId
          ? overdueCustomersFixture.items.filter(
              (entry) => entry.seller?.id === sellerId,
            )
          : overdueCustomersFixture.items;

        return HttpResponse.json({
          sellers: overdueCustomersFixture.sellers,
          items: filteredItems,
        });
      }),
    );

    renderPage();
    const user = userEvent.setup();

    await screen.findByRole("table", { name: /Clientes em atraso/i });

    const select = screen.getByRole("combobox", { name: /Carteira/i });
    await user.selectOptions(select, "seller-patricia");

    const filteredTable = await screen.findByRole("table", {
      name: /Clientes em atraso/i,
    });
    expect(
      await within(filteredTable).findByText("Elétrica Arcoverde ME"),
    ).toBeInTheDocument();
    expect(
      within(filteredTable).queryByText("Comercial Sobral S.A."),
    ).not.toBeInTheDocument();
    expect(requestedSellerIds).toContain("seller-patricia");
  });

  it("filters visible rows by customer name or ERP code in the search box", async () => {
    serve();
    renderPage();
    const user = userEvent.setup();

    const table = await screen.findByRole("table", {
      name: /Clientes em atraso/i,
    });

    const search = screen.getByRole("searchbox", { name: /Buscar cliente/i });
    await user.type(search, "C0072");

    expect(
      within(table).getByText("Instaladora Surubim S.A."),
    ).toBeInTheDocument();
    expect(
      within(table).queryByText("Comercial Sobral S.A."),
    ).not.toBeInTheDocument();
  });

  it("shows loading, empty state, and error recovery via retry", async () => {
    server.use(
      http.get(url, async () => {
        await delay("infinite");
        return HttpResponse.json({ sellers: [], items: [] });
      }),
    );
    const { unmount } = renderPage();
    expect(await screen.findByRole("status")).toHaveTextContent(
      /Carregando clientes em atraso/i,
    );
    unmount();

    serve({ sellers: [], items: [] });
    const emptyView = renderPage();
    expect(
      await screen.findByText("Nenhum cliente com títulos vencidos."),
    ).toBeInTheDocument();
    expect(screen.getByText("0 dias")).toBeInTheDocument();
    expect(screen.getByText("Sem títulos vencidos")).toBeInTheDocument();
    emptyView.unmount();

    server.use(http.get(url, () => HttpResponse.json({}, { status: 500 })));
    renderPage();
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(
      "Não foi possível carregar os clientes em atraso.",
    );
    expect(alert).toHaveTextContent(serverReason);

    serve();
    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(
      await screen.findByRole("table", { name: /Clientes em atraso/i }),
    ).toBeInTheDocument();
  });
});

it("sorts only visible customers and keeps server order for equal amounts", async () => {
  const [first, second, third] = overdueCustomersFixture.items;
  let calls = 0;
  server.use(
    http.get(url, () => {
      calls += 1;
      return HttpResponse.json({
        ...overdueCustomersFixture,
        items: [
          { ...first, overdueCents: 800, seller: null },
          { ...second, overdueCents: 400 },
          { ...third, overdueCents: 800 },
        ],
      });
    }),
  );
  renderPage();
  const table = await screen.findByRole("table", {
    name: "Clientes em atraso",
  });
  const order = screen.getByRole("combobox", { name: "Ordenar por" });
  const rows = () =>
    within(table)
      .getAllByRole("row")
      .slice(1)
      .map((row) => within(row).getByText(/^C\d+$/).textContent);
  const firstCode = first.customer.code;
  const secondCode = second.customer.code;
  const thirdCode = third.customer.code;

  expect(within(table).getByText("Sem carteira")).toBeInTheDocument();
  expect(
    within(order).getByRole("option", { name: "Maior atraso" }),
  ).toHaveProperty("selected", true);
  expect(rows()).toEqual([firstCode, secondCode, thirdCode]);

  const user = userEvent.setup();
  for (const [label, names] of [
    ["Menor atraso", [thirdCode, secondCode, firstCode]],
    ["Maior valor", [firstCode, thirdCode, secondCode]],
    ["Menor valor", [secondCode, firstCode, thirdCode]],
    ["Maior atraso", [firstCode, secondCode, thirdCode]],
  ] as const) {
    await user.selectOptions(
      order,
      within(order).getByRole("option", { name: label }),
    );
    expect(rows()).toEqual(names);
  }

  const search = screen.getByRole("searchbox", { name: "Buscar cliente" });
  await user.type(search, second.customer.code);
  expect(rows()).toEqual([secondCode]);
  expect(screen.getByText("em 1 carteira")).toBeInTheDocument();
  await user.selectOptions(
    order,
    within(order).getByRole("option", { name: "Maior valor" }),
  );
  expect(rows()).toEqual([secondCode]);
  expect(screen.getByText("em 1 carteira")).toBeInTheDocument();
  expect(
    screen.getByText("em 1 carteira").parentElement!.className,
  ).not.toMatch(/hover:/);
  expect(calls).toBe(1);
});
