// Change s2-02-web-customer-search, cycle 2: the customer card on /clientes/:id.
// Real routes with a simulated API. Customers and amounts are invented.
import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { server } from "@/shared/testing/msw/server";
import { apiUrl } from "@/shared/testing/test-api-client";

import {
  expectNoServerText,
  failureReasons,
  handleSession,
  problem,
  renderAt,
  serverMessage,
  signInHeading,
  unauthorized,
} from "./testing/router-harness";

const customerId = "00000000-0000-4000-8000-000000000001";
const cardPath = `/clientes/${customerId}`;
const pending = "Carregando cliente…";
const missing = "Cliente não encontrado.";
const failed = "Não foi possível carregar o cliente.";
const noAccess = "Você não tem acesso a esta página";
const retry = "Tentar novamente";
const backToSearch = "Voltar à busca";
const newOrder = "Novo pedido";

type Card = ReturnType<typeof buildCard>;

function buildCard(overrides: Record<string, unknown> = {}) {
  return {
    id: customerId,
    erpId: "C0001",
    name: "Construtora Maracatu Ltda",
    cnpj: "61636375000137",
    city: "Recife",
    state: "PE",
    segment: "Construção",
    status: "ACTIVE",
    seller: {
      id: "11111111-1111-4111-8111-111111111111",
      name: "Patrícia Lins",
    } as { id: string; name: string } | null,
    erpSellerName: "PATRICIA LINS" as string | null,
    credit: {
      limitCents: 1_000_000,
      openCents: 300_000,
      overdueCents: 200_000,
      availableCents: 500_000,
    },
    overdueReceivables: [] as {
      erpId: number;
      installment: string;
      amountCents: number;
      dueDate: string;
      daysOverdue: number;
    }[],
    erpRefreshedAt: "2026-12-10T15:30:00.000Z",
    newOrder: { allowed: true, reason: null as string | null },
    risk: null as unknown,
    ...overrides,
  };
}

const receivable = (
  erpId: number,
  dueDate: string,
  daysOverdue: number,
  amountCents = 150_000,
) => ({ erpId, installment: "1/3", amountCents, dueDate, daysOverdue });

const answer = (card: Card = buildCard()) => HttpResponse.json(card);

// Records the path of every card request.
function handleCard(
  respond: () => Response | Promise<Response> = () => answer(),
) {
  const requests: string[] = [];

  server.use(
    http.get(apiUrl("api/v1/customers/:id"), ({ request }) => {
      requests.push(new URL(request.url).pathname);

      return respond();
    }),
  );

  return requests;
}

function handleSearch() {
  server.use(
    http.get(apiUrl("api/v1/customers"), () =>
      HttpResponse.json({ customers: [buildCard()] }),
    ),
  );
}

function openCard(role = "SELLER") {
  const session = handleSession(role);
  const router = renderAt(cardPath);

  return { ...session, router };
}

const findName = () =>
  screen.findByRole("heading", {
    level: 1,
    name: "Construtora Maracatu Ltda",
  });

// The value beside a label of a description list.
const valueOf = (label: string) =>
  screen.getByText(label, { selector: "dt" }).nextElementSibling;

const queryValueLabel = (label: string) =>
  screen.queryByText(label, { selector: "dt" });

async function showCard(
  overrides: Record<string, unknown> = {},
  role = "SELLER",
) {
  const requests = handleCard(() => answer(buildCard(overrides)));
  const opened = openCard(role);

  await findName();

  return { ...opened, requests };
}

describe("card identity", () => {
  it("shows the identity fields and the status label", async () => {
    const { requests } = await showCard({ status: "BLOCKED" }, "MANAGER");

    expect(valueOf("Código")).toHaveTextContent("C0001");
    expect(valueOf("CNPJ")).toHaveTextContent("61.636.375/0001-37");
    expect(valueOf("Cidade/UF")).toHaveTextContent("Recife/PE");
    expect(valueOf("Segmento")).toHaveTextContent("Construção");
    expect(valueOf("Situação")).toHaveTextContent("Bloqueado");
    expect(requests).toEqual([`/api/v1/customers/${customerId}`]);
  });

  it.each(["MANAGER", "FINANCE"])(
    "shows the portfolio seller to %s",
    async (role) => {
      await showCard({}, role);

      expect(valueOf("Vendedor")).toHaveTextContent("Patrícia Lins");
      expect(screen.queryByText(/Vendedor no ERP/)).not.toBeInTheDocument();
    },
  );

  it("shows the ERP seller name when there is no seller account", async () => {
    await showCard(
      { seller: null, erpSellerName: "VENDEDOR SEM CONTA" },
      "MANAGER",
    );

    expect(valueOf("Vendedor")).toHaveTextContent("Sem vendedor");
    expect(
      screen.getByText("Vendedor no ERP: VENDEDOR SEM CONTA"),
    ).toBeInTheDocument();
  });

  it("shows no seller information to a seller", async () => {
    await showCard();

    expect(queryValueLabel("Vendedor")).not.toBeInTheDocument();
    expect(screen.queryByText(/Patrícia Lins/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Vendedor no ERP/)).not.toBeInTheDocument();
  });
});

describe("credit block", () => {
  it("shows the four amounts as received", async () => {
    await showCard();

    expect(
      screen.getByRole("heading", { name: "Situação de crédito" }),
    ).toBeInTheDocument();
    expect(valueOf("Limite de crédito")).toHaveTextContent("R$ 10.000,00");
    expect(valueOf("Em aberto")).toHaveTextContent("R$ 3.000,00");
    expect(valueOf("Vencido")).toHaveTextContent("R$ 2.000,00");
    expect(valueOf("Crédito disponível")).toHaveTextContent("R$ 5.000,00");
    expect(screen.queryByText(/Limite excedido/)).not.toBeInTheDocument();
  });

  it("says by how much the limit is exceeded", async () => {
    await showCard({
      credit: {
        limitCents: 100_000,
        openCents: 130_000,
        overdueCents: 0,
        availableCents: -30_000,
      },
    });

    expect(valueOf("Crédito disponível")).toHaveTextContent("-R$ 300,00");
    expect(valueOf("Crédito disponível")).toHaveTextContent(
      "Limite excedido em R$ 300,00",
    );
  });
});

const dataRows = () =>
  within(screen.getByRole("table"))
    .getAllByRole("row")
    .slice(1)
    .filter((row) => !row.textContent?.includes("Total vencido"));

const cellsOf = (row: HTMLElement) =>
  within(row)
    .getAllByRole("cell")
    // Currency is formatted with a non-breaking space.
    .map((cell) => cell.textContent?.replace(/\s/g, " "));

describe("overdue receivables", () => {
  it("lists them in the order received, with one day and several days", async () => {
    await showCard({
      overdueReceivables: [
        receivable(102, "2026-11-04", 30, 20_000),
        receivable(101, "2026-12-03", 1, 10_000),
      ],
    });

    expect(
      screen.getByRole("heading", { name: "Títulos vencidos" }),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("table"))
        .getAllByRole("columnheader")
        .map((header) => header.textContent),
    ).toEqual(["Título", "Parcela", "Vencimento", "Valor", "Atraso"]);
    expect(dataRows().map(cellsOf)).toEqual([
      ["102", "1/3", "04/11/2026", "R$ 200,00", "30 dias"],
      ["101", "1/3", "03/12/2026", "R$ 100,00", "1 dia"],
    ]);
  });

  // The server's order is the one on screen: no column below follows a sort,
  // upwards or downwards, so a page that sorted would change the order.
  it("lists them in the order received when no column is sorted", async () => {
    await showCard({
      overdueReceivables: [
        receivable(5, "2026-11-20", 15, 30_000),
        receivable(9, "2026-12-03", 2, 10_000),
        receivable(2, "2026-11-04", 31, 20_000),
      ],
    });

    expect(dataRows().map(cellsOf)).toEqual([
      ["5", "1/3", "20/11/2026", "R$ 300,00", "15 dias"],
      ["9", "1/3", "03/12/2026", "R$ 100,00", "2 dias"],
      ["2", "1/3", "04/11/2026", "R$ 200,00", "31 dias"],
    ]);
  });

  // Run in time zones behind and ahead of UTC: the day must never move.
  it("shows due dates as DD/MM/YYYY without shifting a day", async () => {
    await showCard({
      overdueReceivables: [
        receivable(1, "2026-01-01", 337),
        receivable(2, "2026-03-01", 278),
        receivable(3, "2025-12-31", 338),
      ],
    });

    expect(dataRows().map((row) => cellsOf(row)[2])).toEqual([
      "01/01/2026",
      "01/03/2026",
      "31/12/2025",
    ]);
  });

  it("says that nothing is overdue", async () => {
    await showCard();

    expect(screen.getByText("Nenhum título vencido.")).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });
});

describe("new order action", () => {
  it.each(["SELLER", "MANAGER"])(
    "opens the order builder for the customer when %s is allowed",
    async (role) => {
      server.use(
        http.get(apiUrl("api/v1/orders"), () =>
          HttpResponse.json({ orders: [] }),
        ),
      );
      const { router } = await showCard({}, role);
      const link = screen.getByRole("link", { name: newOrder });
      expect(link).toHaveAttribute(
        "href",
        `/pedidos/novo?clienteId=${customerId}`,
      );

      await userEvent.setup().click(link);

      expect(
        await screen.findByRole("heading", { name: "Rascunhos do cliente" }),
      ).toBeInTheDocument();
      expect(router.state.location.search).toBe(`?clienteId=${customerId}`);
    },
  );

  async function expectUnavailable(
    router: ReturnType<typeof renderAt>,
    reason: string,
  ) {
    const control = screen.getByRole("button", { name: newOrder });

    expect(control).toHaveAttribute("aria-disabled", "true");
    expect(control).not.toHaveAttribute("disabled");
    expect(control).toHaveAccessibleDescription(reason);
    expect(screen.getByText(reason)).toBeVisible();
    expect(
      screen.queryByRole("link", { name: newOrder }),
    ).not.toBeInTheDocument();

    const user = userEvent.setup();
    await user.click(control);
    expect(control).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(router.state.location.pathname).toBe(cardPath);
  }

  it.each([
    ["BLOCKED", "Pedido indisponível: o cliente está bloqueado."],
    ["INACTIVE", "Pedido indisponível: o cliente está inativo."],
    ["PROSPECT", "Pedido indisponível: o cliente ainda é um prospecto."],
  ])("is unavailable for a %s customer", async (status, reason) => {
    const { router } = await showCard({
      status,
      newOrder: { allowed: false, reason: "customer-not-active" },
    });

    await expectUnavailable(router, reason);
  });

  // Characterization of the documented fallback: it passed when written,
  // because the code already existed.
  it("characterization: gives a neutral reason for an ACTIVE customer refused as not active", async () => {
    const { router } = await showCard({
      status: "ACTIVE",
      newOrder: { allowed: false, reason: "customer-not-active" },
    });

    await expectUnavailable(
      router,
      "Pedido indisponível: o cliente não está ativo.",
    );
  });

  it("is unavailable to finance", async () => {
    const { router } = await showCard(
      { newOrder: { allowed: false, reason: "role-cannot-order" } },
      "FINANCE",
    );

    await expectUnavailable(
      router,
      "Pedido indisponível: o financeiro não monta pedidos.",
    );
  });
});

describe("customer churn risk", () => {
  it("says it is not available when risk has not been calculated", async () => {
    await showCard({ risk: null });

    const heading = screen.getByRole("heading", { name: "Risco de perda" });
    expect(heading.closest("section")).toHaveTextContent(
      /Ainda não disponível\..*Sem avaliação calculada/,
    );
  });

  it.each([
    ["HIGH", "Alto"],
    ["MEDIUM", "Médio"],
    ["LOW", "Baixo"],
  ])(
    "shows the risk reason and calculation date for %s",
    async (band, label) => {
      await showCard({
        risk: {
          band,
          mainReason: "Comprou menos nos últimos 3 meses.",
          calculatedAt: "2026-11-23T06:00:00.000Z",
        },
      });

      const section = screen
        .getByRole("heading", { name: "Risco de perda" })
        .closest("section");
      expect(section).toHaveTextContent(label);
      expect(section).toHaveTextContent("Comprou menos nos últimos 3 meses.");
      expect(section).toHaveTextContent("Calculado em 23/11/2026");
    },
  );
});

describe("last sync on the card", () => {
  it("characterization: shows the card with the ERP outage notice", async () => {
    server.use(
      http.get(apiUrl("api/v1/sync/status"), () =>
        HttpResponse.json({
          lastSuccessfulSyncAt: "2026-11-27T17:05:00.000Z",
          running: false,
          erpAvailable: false,
        }),
      ),
    );
    await showCard();

    expect(
      await screen.findByRole("button", {
        name: /^ERP fora do ar · dados de /,
      }),
    ).toBeInTheDocument();
    expect(valueOf("Crédito disponível")).toHaveTextContent("R$ 5.000,00");
  });
});

describe("card states and failures", () => {
  it("says that the customer is being loaded", async () => {
    const held = Promise.withResolvers<Response>();
    handleCard(() => held.promise);
    openCard();

    expect(await screen.findByText(pending)).toBeInTheDocument();
    held.resolve(answer());
    expect(await findName()).toBeInTheDocument();
    expect(screen.queryByText(pending)).not.toBeInTheDocument();
  });

  it.each([404, 400])(
    "says the customer was not found after a %i, without a retry",
    async (status) => {
      const requests = handleCard(() => problem(status, serverMessage));
      openCard();

      expect(await screen.findByText(missing)).toBeInTheDocument();
      expect(screen.getByRole("link", { name: backToSearch })).toHaveAttribute(
        "href",
        "/clientes",
      );
      expect(
        screen.queryByRole("button", { name: retry }),
      ).not.toBeInTheDocument();
      expectNoServerText();
      expect(requests).toHaveLength(1);
    },
  );

  it.each([
    [
      "a server error",
      () => problem(500, serverMessage),
      failureReasons.server,
    ],
    [
      "a connection error",
      () => HttpResponse.error(),
      failureReasons.connection,
    ],
  ])(
    "shows a safe reason after %s and loads again on request",
    async (_label, failure, reason) => {
      let isDown = true;
      handleCard(() => (isDown ? failure() : answer()));
      openCard();

      expect(await screen.findByText(failed)).toBeInTheDocument();
      expect(screen.getByText(reason)).toBeInTheDocument();
      expectNoServerText();

      isDown = false;
      await userEvent
        .setup()
        .click(screen.getByRole("button", { name: retry }));

      expect(await findName()).toBeInTheDocument();
      expect(screen.queryByText(failed)).not.toBeInTheDocument();
    },
  );

  it("keeps the failure and the focus on the action while the retry is in flight", async () => {
    const held = Promise.withResolvers<void>();
    let isDown = true;
    handleCard(async () => {
      if (isDown) {
        return problem(500, serverMessage);
      }

      await held.promise;

      return answer();
    });
    openCard();
    const action = await screen.findByRole("button", { name: retry });
    isDown = false;
    const user = userEvent.setup();

    action.focus();
    await user.keyboard("{Enter}");

    expect(await screen.findByText(pending)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: retry })).toBe(action);
    expect(action).toHaveFocus();
    expect(action).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByText(failed)).toBeInTheDocument();
    expect(screen.getByText(failureReasons.server)).toBeInTheDocument();
    expectNoServerText();

    held.resolve();
    expect(await findName()).toBeInTheDocument();
    expect(screen.queryByText(failed)).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: retry }),
    ).not.toBeInTheDocument();
  });

  // Characterization, written after the Green: it passed when written. The
  // retry fails differently, so the reason shows which failure is on screen.
  it("characterization: shows the new failure and gives the action back, still focused, when the retry fails again", async () => {
    const held = Promise.withResolvers<void>();
    let isDown = false;
    handleCard(async () => {
      if (!isDown) {
        return problem(500, serverMessage);
      }

      await held.promise;

      return HttpResponse.error();
    });
    openCard();
    const action = await screen.findByRole("button", { name: retry });
    isDown = true;
    const user = userEvent.setup();

    action.focus();
    await user.keyboard("{Enter}");
    await screen.findByText(pending);
    held.resolve();

    expect(
      await screen.findByText(failureReasons.connection),
    ).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText(pending)).toBeNull());
    expect(screen.queryByText(failureReasons.server)).not.toBeInTheDocument();
    expect(screen.getByText(failed)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: retry })).toBe(action);
    expect(action).toHaveFocus();
    expect(action).not.toHaveAttribute("aria-disabled", "true");
  });

  it("draws no partial card for an answer off contract", async () => {
    // Unavailable without a reason breaks the published rule.
    handleCard(() =>
      answer(buildCard({ newOrder: { allowed: false, reason: null } })),
    );
    openCard();

    expect(await screen.findByText(failed)).toBeInTheDocument();
    expect(screen.getByText(failureReasons.server)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: retry })).toBeInTheDocument();
    expect(screen.queryByText(/Maracatu/)).not.toBeInTheDocument();
  });

  it("checks the session after a 401 and goes to the sign-in", async () => {
    const session = handleSession("SELLER");
    handleCard(() => {
      session.session.active = false;

      return unauthorized();
    });
    const router = renderAt(cardPath);

    expect(
      await screen.findByRole("heading", { name: signInHeading }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/entrar");
  });

  it("shows no customer data after a 403 and checks the session", async () => {
    handleCard(() => problem(403, serverMessage));
    const { identityRequests } = openCard();

    expect(await screen.findByText(noAccess)).toBeInTheDocument();
    expect(screen.queryByText(/Maracatu/)).not.toBeInTheDocument();
    expectNoServerText();
    // The page guard asks once; the refusal asks again.
    await waitFor(() => expect(identityRequests.length).toBeGreaterThan(1));
  });

  it("refuses an administrator without a customer request", async () => {
    const requests = handleCard();
    openCard("ADMIN");

    expect(await screen.findByText(noAccess)).toBeInTheDocument();
    expect(requests).toEqual([]);
  });
});

describe("card refused after it was shown", () => {
  // Opens a card, leaves it, then opens it again with the server refusing.
  async function reopenRefused(refusal: () => Response) {
    let isRefused = false;
    handleCard(() => (isRefused ? refusal() : answer()));
    const opened = openCard();
    await findName();
    await act(() => opened.router.navigate("/clientes"));
    const checks = opened.identityRequests.length;

    isRefused = true;
    await act(() => opened.router.navigate(cardPath));

    return { ...opened, checks };
  }

  it("shows none of the earlier values after a 403", async () => {
    await reopenRefused(() => problem(403, serverMessage));

    expect(await screen.findByText(noAccess)).toBeInTheDocument();
    expect(screen.queryByText(/Maracatu/)).not.toBeInTheDocument();
    expect(screen.queryByText("C0001")).not.toBeInTheDocument();
    expectNoServerText();
  });

  // Characterization of a 401 while the session still holds (a stale cookie
  // seen by one request): it passed when written. The screen shows none of the
  // earlier values, asks the session again and offers a retry.
  it("characterization: shows none of the earlier values after a 401 and checks the session", async () => {
    const { identityRequests, checks } = await reopenRefused(unauthorized);

    expect(await screen.findByText(failed)).toBeInTheDocument();
    expect(screen.queryByText(/Maracatu/)).not.toBeInTheDocument();
    expect(screen.queryByText("C0001")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: retry })).toBeInTheDocument();
    // Opening the route asks the session once (the page guard); the refusal
    // asks again.
    await waitFor(() =>
      expect(identityRequests.length).toBeGreaterThanOrEqual(checks + 2),
    );
  });
});

describe("retry on a card that was shown before", () => {
  // With an earlier answer cached, a second refetch would cancel the one in
  // flight and send another request, so only the action's guard prevents it.
  // Characterization, written after the Green: it passed when written.
  it("characterization: makes one request when the retry is activated twice in flight", async () => {
    const held = Promise.withResolvers<void>();
    let phase: "up" | "down" | "held" = "up";
    const requests = handleCard(async () => {
      if (phase === "up") {
        return answer();
      }

      if (phase === "held") {
        await held.promise;

        return answer();
      }

      return problem(500, serverMessage);
    });
    const { router } = openCard();
    await findName();
    await act(() => router.navigate("/clientes"));
    phase = "down";
    await act(() => router.navigate(cardPath));
    const action = await screen.findByRole("button", { name: retry });
    const before = requests.length;
    phase = "held";
    const user = userEvent.setup();

    await user.click(action);
    await waitFor(() => expect(requests).toHaveLength(before + 1));
    await user.click(action);
    await user.keyboard("{Enter}");
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));

    expect(
      requests.length - before,
      "requests made by activating the retry twice and pressing Enter",
    ).toBe(1);
    held.resolve();
    expect(await findName()).toBeInTheDocument();
  });
});

describe("card loaded on every opening", () => {
  it("asks again and never shows the earlier answer meanwhile", async () => {
    const second = Promise.withResolvers<Response>();
    let opening = 0;
    const requests = handleCard(() =>
      ++opening === 1 ? answer() : second.promise,
    );
    const { router } = openCard();
    await findName();
    await act(() => router.navigate("/clientes"));

    await act(() => router.navigate(cardPath));

    expect(await screen.findByText(pending)).toBeInTheDocument();
    expect(screen.queryByText(/Maracatu/)).not.toBeInTheDocument();
    second.resolve(answer(buildCard({ name: "Construtora Surubim Ltda" })));
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Construtora Surubim Ltda",
      }),
    ).toBeInTheDocument();
    expect(requests).toHaveLength(2);
  });
});

describe("back to the search", () => {
  async function openFromSearch() {
    handleSearch();
    handleCard();
    handleSession("SELLER");
    const router = renderAt("/clientes?q=maracatu");

    await userEvent
      .setup()
      .click(
        await screen.findByRole("link", { name: "Construtora Maracatu Ltda" }),
      );
    await findName();

    return router;
  }

  async function expectSameSearch(router: ReturnType<typeof renderAt>) {
    expect(
      await screen.findByRole("searchbox", {
        name: "Buscar cliente por nome, código ou CNPJ",
      }),
    ).toHaveValue("maracatu");
    expect(router.state.location.search).toBe("?q=maracatu");
    expect(
      await screen.findByRole("link", { name: "Construtora Maracatu Ltda" }),
    ).toBeInTheDocument();
  }

  it("returns to the same search with the back link", async () => {
    const router = await openFromSearch();

    await userEvent
      .setup()
      .click(screen.getByRole("link", { name: backToSearch }));

    await expectSameSearch(router);
  });

  it("returns to the same search with the browser's back", async () => {
    const router = await openFromSearch();

    await act(() => router.navigate(-1));

    await expectSameSearch(router);
  });
});

const precedes = (first: Node, second: Node) =>
  Boolean(
    first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING,
  );

const allRows = () => within(screen.getByRole("table")).getAllByRole("row");

describe("card header and identity placement", () => {
  it("opens with the name as main heading, then code, segment and status in the header", async () => {
    await showCard({ status: "BLOCKED" });

    const heading = await findName();
    const header = heading.closest("header")!;
    expect(within(header).getByText("Código", { selector: "dt" })).toHaveClass(
      "sr-only",
    );
    expect(valueOf("Código")).toHaveTextContent("C0001");
    expect(valueOf("Segmento")).toHaveTextContent("Construção");
    expect(valueOf("Situação")).toHaveTextContent("Bloqueado");
    for (const label of ["Código", "Segmento", "Situação"]) {
      expect(header).toContainElement(valueOf(label) as HTMLElement);
    }
    expect(
      within(header).getByRole("link", { name: newOrder }),
    ).toBeInTheDocument();
    expect(
      precedes(screen.getByRole("link", { name: backToSearch }), heading),
    ).toBe(true);
  });

  it("shows CNPJ and city below the credit section, outside the header", async () => {
    await showCard();

    const header = (await findName()).closest("header")!;
    const credit = screen.getByRole("heading", { name: "Situação de crédito" });
    const cnpj = screen.getByText("CNPJ", { selector: "dt" });
    const city = screen.getByText("Cidade/UF", { selector: "dt" });
    expect(header).not.toContainElement(cnpj);
    expect(header).not.toContainElement(city);
    expect(precedes(credit, cnpj)).toBe(true);
    expect(precedes(credit, city)).toBe(true);
    expect(valueOf("CNPJ")).toHaveTextContent("61.636.375/0001-37");
    expect(valueOf("Cidade/UF")).toHaveTextContent("Recife/PE");
  });

  it("shows no seller information, not even the empty marker, to a role outside the list", async () => {
    await showCard({ seller: null, erpSellerName: "VENDEDOR SEM CONTA" });

    expect(queryValueLabel("Vendedor")).not.toBeInTheDocument();
    expect(screen.queryByText(/Sem vendedor/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Vendedor no ERP/)).not.toBeInTheDocument();
    expect(screen.queryByText(/VENDEDOR SEM CONTA/)).not.toBeInTheDocument();
  });

  it("says there is no credit limit only when the limit is not positive", async () => {
    await showCard();

    expect(
      screen.queryByText("Sem limite de crédito cadastrado."),
    ).not.toBeInTheDocument();
  });
});

describe("overdue receivables header and total", () => {
  it("shows N títulos in the header and the total row with the credit's overdue amount", async () => {
    await showCard({
      overdueReceivables: [
        receivable(102, "2026-11-04", 30, 20_000),
        receivable(101, "2026-12-03", 1, 10_000),
      ],
    });

    const section = screen
      .getByRole("heading", { name: "Títulos vencidos" })
      .closest("section")!;
    expect(within(section).getByText("2 títulos")).toBeInTheDocument();
    const total = allRows().at(-1)!;
    expect(within(total).getByRole("rowheader")).toHaveTextContent(
      "Total vencido",
    );
    // The amount received in the credit, not the sum of the rows (R$ 300,00).
    expect(total.textContent?.replace(/\s/g, " ")).toContain("R$ 2.000,00");
    expect(total.textContent).not.toContain("300,00");
  });

  it("shows 1 título for a single receivable", async () => {
    await showCard({
      overdueReceivables: [receivable(101, "2026-12-03", 1, 10_000)],
    });

    const section = screen
      .getByRole("heading", { name: "Títulos vencidos" })
      .closest("section")!;
    expect(within(section).getByText("1 título")).toBeInTheDocument();
    expect(within(section).queryByText("1 títulos")).not.toBeInTheDocument();
  });

  it("puts the total row after the rows received, in the order received", async () => {
    await showCard({
      overdueReceivables: [
        receivable(5, "2026-11-20", 15, 30_000),
        receivable(9, "2026-12-03", 2, 10_000),
        receivable(2, "2026-11-04", 31, 20_000),
      ],
    });

    const rows = allRows();
    expect(rows).toHaveLength(5);
    expect(rows.slice(1, 4).map((row) => cellsOf(row)[0])).toEqual([
      "5",
      "9",
      "2",
    ]);
    expect(rows[4]).toHaveTextContent("Total vencido");
  });

  it("shows neither a count nor a total when nothing is overdue", async () => {
    await showCard();

    const section = screen
      .getByRole("heading", { name: "Títulos vencidos" })
      .closest("section")!;
    expect(section).toHaveTextContent("Nenhum título vencido.");
    expect(screen.queryByText("Total vencido")).not.toBeInTheDocument();
    expect(screen.queryByText(/\d+ títulos?/)).not.toBeInTheDocument();
  });
});
