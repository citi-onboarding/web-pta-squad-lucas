import { onlineManager } from "@tanstack/react-query";
import { act, cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";

import { customerId, firstDraft } from "@/features/orders/__tests__/fixtures";
import { snapshot } from "@/features/orders/__tests__/send-fixtures";
import {
  aguaViva,
  ana,
  atacado,
  draftOrder,
  manyOrders,
  mercadoSol,
  patricia,
  sentDetail,
  sentOrder,
} from "@/features/orders/__tests__/tracked-order-fixtures";
import type {
  TrackedStatus,
  TrackedSummary,
} from "@/features/orders/__tests__/tracked-order-fixtures";
import {
  cursorAfter,
  problem,
  trackedOrdersApi,
} from "@/features/orders/__tests__/tracked-order-handlers";
import { server } from "@/shared/testing/msw/server";
import { apiUrl } from "@/shared/testing/test-api-client";

import {
  buildUser,
  failureReasons,
  handleIdentity,
  handleSession,
  renderAt,
  signInHeading,
  unauthorized,
} from "./testing/router-harness";

const listUrl = apiUrl("api/v1/orders/mine");
const detailPath = `/pedidos/${sentDetail.id}`;

const loadingText = "Carregando pedidos…";
const loadingMoreText = "Carregando mais pedidos…";
const loadFailure = "Não foi possível carregar os pedidos.";
const nextPageFailure = "Não foi possível carregar mais pedidos.";
const noOrders = "Você ainda não criou nenhum pedido.";
const noMatches = "Nenhum pedido encontrado com esses filtros.";
const noAccess = "Você não tem acesso a esta página";
const menuNote = "O menu mostra os clientes dos pedidos já carregados.";

const statusLabels: [TrackedStatus, string][] = [
  ["DRAFT", "Rascunho"],
  ["SENDING", "Enviando"],
  ["SENT_TO_ERP", "Enviado ao ERP"],
  ["SEND_ERROR", "Erro de envio"],
  ["CREDIT_BLOCKED", "Crédito bloqueado"],
  ["AWAITING_FINANCE", "Aguardando financeiro"],
  ["APPROVED", "Aprovado"],
  ["REJECTED", "Recusado"],
];

// Answers an attempt in place of the simulated API, or lets it through.
type Intercept = (
  attempt: number,
) => Response | undefined | Promise<Response | undefined>;

// Records every list request, whoever answers it.
function simulateOrders(orders: TrackedSummary[] = [], intercept?: Intercept) {
  const requests: URL[] = [];
  server.use(
    http.get(listUrl, ({ request }) => {
      requests.push(new URL(request.url));

      return intercept?.(requests.length);
    }),
    ...trackedOrdersApi({ orders }).handlers,
  );

  return requests;
}

const failAlways = (status: number) => () => problem(status);

function openAt(path = "/pedidos", role = "SELLER") {
  const identityRequests = handleIdentity(() =>
    HttpResponse.json(buildUser(role)),
  );
  const router = renderAt(path);

  return { router, identityRequests };
}

// The list rows: links to one order. The menu link has no order ID.
const orderRows = () =>
  screen
    .queryAllByRole("link")
    .filter((link) =>
      /^\/pedidos\/7\d{7}-/.test(link.getAttribute("href") ?? ""),
    );

const listedIds = () =>
  orderRows().map((row) =>
    (row.getAttribute("href") ?? "").replace("/pedidos/", ""),
  );

// The table row that holds each order link, in screen order.
const tableRows = () =>
  orderRows().map((link) => link.closest("tr") as HTMLElement | null);

// Each cell of a row holds every fragment listed for it, in column order.
function expectCells(
  row: HTMLElement | null | undefined,
  cells: (string | RegExp)[][],
) {
  expect(row).toBeInstanceOf(HTMLTableRowElement);
  const found = [...row!.children];
  expect(found).toHaveLength(cells.length);
  cells.forEach((fragments, index) => {
    for (const fragment of fragments) {
      expect(found[index]).toHaveTextContent(fragment);
    }
  });
}

const main = () => screen.getByRole("main");

const ids = (orders: TrackedSummary[]) => orders.map((order) => order.id);

async function expectListed(orders: TrackedSummary[]) {
  await waitFor(() => expect(listedIds()).toEqual(ids(orders)));
}

async function expectAnnounced(text: string) {
  await waitFor(() =>
    expect(
      screen.queryAllByRole("status").map((region) => region.textContent),
    ).toContain(text),
  );
}

async function expectAlert(text: string) {
  await waitFor(() =>
    expect(
      screen
        .queryAllByRole("alert")
        .map((alert) => alert.textContent)
        .join(" "),
    ).toContain(text),
  );

  return screen.getByRole("alert");
}

const select = (name: "Cliente" | "Status") =>
  screen.getByRole("combobox", { name });

const optionTexts = (name: "Cliente" | "Status") =>
  within(select(name))
    .getAllByRole("option")
    .map((option) => option.textContent);

const button = (name: string) => screen.getByRole("button", { name });
const queryButton = (name: string) => screen.queryByRole("button", { name });

async function click(element: Element) {
  await userEvent.setup().click(element);
}

async function choose(name: "Cliente" | "Status", option: string) {
  await userEvent.setup().selectOptions(select(name), option);
}

function expectNoServerText() {
  expect(screen.queryByText(/Server text|SERVER DETAIL/)).toBeNull();
}

describe("order tracking access by role", () => {
  it("shows a SELLER their portfolio orders as 'Meus pedidos' without seller column or filter", async () => {
    simulateOrders([draftOrder]);

    openAt("/pedidos", "SELLER");

    await expectListed([draftOrder]);
    expect(
      screen.getByRole("heading", { name: "Meus pedidos" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("combobox", { name: "Vendedor" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("columnheader", { name: "Vendedor" }),
    ).not.toBeInTheDocument();
  });

  it.each(["MANAGER", "FINANCE"] as const)(
    "shows %s all sellers' orders as 'Pedidos' with Vendedor column and sellerId filter",
    async (role) => {
      const requests = simulateOrders([draftOrder, sentOrder]);

      openAt("/pedidos", role);

      await expectListed([draftOrder, sentOrder]);
      expect(
        screen.getByRole("heading", { level: 1, name: "Pedidos" }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("columnheader", { name: "Vendedor" }),
      ).toBeInTheDocument();
      const table = screen.getByRole("table");
      expect(within(table).getByText(ana.name)).toBeInTheDocument();
      expect(within(table).getByText(patricia.name)).toBeInTheDocument();

      const sellerSelect = screen.getByRole("combobox", { name: "Vendedor" });
      await userEvent.setup().selectOptions(sellerSelect, patricia.id);

      await expectListed([sentOrder]);
      expect(requests.at(-1)?.searchParams.get("sellerId")).toBe(patricia.id);
    },
  );

  it("lets FINANCE open an order detail strictly in read-only mode", async () => {
    const api = trackedOrdersApi({ details: [sentDetail] });
    server.use(...api.handlers);

    openAt(detailPath, "FINANCE");

    expect(
      await screen.findByRole("heading", { name: /Pedido 70000000/i }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Editar|Enviar|Novo pedido/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /Editar|Novo pedido/i }),
    ).not.toBeInTheDocument();
  });

  it("refuses an order detail to ADMIN without a request", async () => {
    const api = trackedOrdersApi({ details: [sentDetail] });
    server.use(...api.handlers);

    openAt(detailPath, "ADMIN");

    expect(await screen.findByText(noAccess)).toBeInTheDocument();
    expect(api.requests).toHaveLength(0);
  });

  it.each(["/pedidos", detailPath])(
    "sends a visitor without a session at %s to sign in",
    async (path) => {
      const api = trackedOrdersApi();
      server.use(...api.handlers);
      handleIdentity(unauthorized);

      const router = renderAt(path);

      expect(
        await screen.findByRole("heading", { name: signInHeading }),
      ).toBeInTheDocument();
      expect(router.state.location.pathname).toBe("/entrar");
      expect(api.requests).toHaveLength(0);
    },
  );

  it("keeps /pedidos/novo opening the draft choice", async () => {
    const requests = simulateOrders([draftOrder]);
    server.use(
      http.get(apiUrl("api/v1/orders"), () =>
        HttpResponse.json({ orders: [] }),
      ),
    );

    openAt(`/pedidos/novo?clienteId=${customerId}`);

    expect(
      await screen.findByRole("heading", { name: "Rascunhos do cliente" }),
    ).toBeInTheDocument();
    expect(requests).toHaveLength(0);
  });

  it("keeps /pedidos/:id/editar opening the order builder", async () => {
    const requests = simulateOrders([draftOrder]);
    server.use(
      http.get(apiUrl(`api/v1/orders/${firstDraft.id}`), () =>
        HttpResponse.json(firstDraft),
      ),
      http.get(apiUrl(`api/v1/orders/${firstDraft.id}/send`), () =>
        HttpResponse.json(snapshot({ orderId: firstDraft.id })),
      ),
    );

    openAt(`/pedidos/${firstDraft.id}/editar`);

    expect(
      await screen.findByRole("heading", { name: "Itens do pedido" }),
    ).toBeInTheDocument();
    expect(requests).toHaveLength(0);
  });
});

describe("order list content", () => {
  const originalTimezone = process.env.TZ;

  afterEach(() => {
    if (originalTimezone === undefined) {
      delete process.env.TZ;
    } else {
      process.env.TZ = originalTimezone;
    }
  });

  it("shows each order as a table row, in the server order", async () => {
    process.env.TZ = "UTC";
    simulateOrders([draftOrder, sentOrder]);

    openAt();

    await expectListed([draftOrder, sentOrder]);
    const [draftLink, sentLink] = orderRows();
    expect(draftLink).toHaveAccessibleName("Pedido 70000000");
    const [draft, sent] = tableRows();
    expectCells(draft, [
      ["Pedido 70000000"],
      ["Mercado Sol", "C0102"],
      ["05/12/2026 10:30"],
      ["Rascunho"],
      ["—", "Sem número no ERP"],
      [/^R\$\s*123,45$/],
    ]);
    expect(sentLink).toHaveAccessibleName("Pedido 70000000");
    expectCells(sent, [
      ["Pedido 70000000"],
      ["Atacado Bom Preço", "C0205"],
      ["04/12/2026 15:00"],
      ["Enviado ao ERP"],
      ["4321"],
      [/^R\$\s*105,00$/],
    ]);
    // The dash of the missing number is not read; its words are.
    const missing = within(draft!).getByText("—");
    expect(missing).toHaveAttribute("aria-hidden", "true");
    expect(within(main()).queryByText("Cliente C0102")).not.toBeInTheDocument();
    expect(within(main()).queryByText(/Nº no ERP \d/)).not.toBeInTheDocument();
  });

  it("names the table columns in order", async () => {
    simulateOrders([draftOrder]);

    openAt();

    await expectListed([draftOrder]);
    expect(
      within(screen.getByRole("table"))
        .getAllByRole("columnheader")
        .map((header) => header.textContent),
    ).toEqual([
      "Pedido",
      "Cliente",
      "Criado em",
      "Status",
      "Nº no ERP",
      "Total",
    ]);
  });

  it("titles the block with the count once the last page is loaded", async () => {
    simulateOrders(manyOrders(3));

    openAt();

    await expectListed(manyOrders(3));
    expect(
      screen.getByRole("heading", { level: 2, name: "Pedidos" }),
    ).toBeInTheDocument();
    expect(screen.getByText("3 pedidos")).toBeInTheDocument();
  });

  it("titles the block without a count while more pages exist", async () => {
    const orders = manyOrders(25);
    simulateOrders(orders);

    openAt();

    await expectListed(orders.slice(0, 20));
    expect(
      screen.getByRole("heading", { level: 2, name: "Pedidos" }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/^\d+ pedidos?$/)).not.toBeInTheDocument();
  });

  it("shows no other amount for an order", async () => {
    simulateOrders([sentOrder]);

    openAt();

    await expectListed([sentOrder]);
    expect(tableRows()[0]?.textContent?.match(/R\$/g)).toHaveLength(1);
  });

  it.each(["row", "keyboard"])("opens an order by %s", async (input) => {
    simulateOrders([sentOrder]);
    server.use(
      ...trackedOrdersApi({ details: [sentDetail] }).handlers.slice(1),
    );
    const { router } = openAt();
    await expectListed([sentOrder]);
    const user = userEvent.setup();

    if (input === "row") {
      // A click anywhere on the row, away from the link.
      const [row] = tableRows();
      expect(row).toBeInstanceOf(HTMLTableRowElement);
      await user.click(within(row!).getByText("Atacado Bom Preço"));
    } else {
      act(() => orderRows()[0]!.focus());
      await user.keyboard("{Enter}");
    }

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(detailPath),
    );
  });
});

describe("order status labels", () => {
  it("writes every status as text and offers the same labels", async () => {
    const orders = statusLabels.map(([status], index) => ({
      ...draftOrder,
      id: `70000000-0000-4000-8000-00000000010${index}`,
      status,
    }));
    simulateOrders(orders);

    openAt();

    await expectListed(orders);
    tableRows().forEach((row, index) =>
      expect(row).toHaveTextContent(statusLabels[index]![1]),
    );
    expect(optionTexts("Status")).toEqual([
      "Todos os status",
      ...statusLabels.map(([, label]) => label),
    ]);
  });
});

describe("order list filters in the address", () => {
  it("filters by status from the first page, in the address", async () => {
    const drafts = manyOrders(25);
    const requests = simulateOrders([...drafts, sentOrder]);
    const { router } = openAt();
    await expectListed(drafts.slice(0, 20));
    await click(button("Carregar mais"));
    await expectListed([...drafts, sentOrder]);

    await choose("Status", "Enviado ao ERP");

    await expectListed([sentOrder]);
    const last = requests.at(-1)?.searchParams;
    expect(last?.get("status")).toBe("SENT_TO_ERP");
    expect(last?.has("cursor")).toBe(false);
    expect(router.state.location.search).toBe("?status=SENT_TO_ERP");
    expect(router.state.historyAction).toBe("REPLACE");
  });

  it("keeps the filters through the back button and a reload", async () => {
    simulateOrders([draftOrder, sentOrder]);
    server.use(
      ...trackedOrdersApi({ details: [sentDetail] }).handlers.slice(1),
    );
    const { router } = openAt();
    await expectListed([draftOrder, sentOrder]);
    await choose("Status", "Enviado ao ERP");
    await expectListed([sentOrder]);
    await choose("Cliente", "Atacado Bom Preço");
    await expectListed([sentOrder]);
    const { search } = router.state.location;
    const expectFiltersShown = async () => {
      await expectListed([sentOrder]);
      expect(select("Status")).toHaveDisplayValue("Enviado ao ERP");
      expect(select("Cliente")).toHaveDisplayValue("Atacado Bom Preço");
    };

    await click(orderRows()[0]!);
    await waitFor(() =>
      expect(router.state.location.pathname).toBe(detailPath),
    );
    await act(() => router.navigate(-1));

    await expectFiltersShown();

    cleanup();
    openAt(`/pedidos${search}`);

    await expectFiltersShown();
  });

  it("clears both filters", async () => {
    simulateOrders([draftOrder, sentOrder]);
    const { router } = openAt(
      `/pedidos?customerId=${atacado.id}&status=SENT_TO_ERP`,
    );
    await expectListed([sentOrder]);

    await click(button("Limpar filtros"));

    await expectListed([draftOrder, sentOrder]);
    expect(router.state.location.search).toBe("");
    expect(select("Cliente")).toHaveDisplayValue("Todos os clientes");
    expect(select("Status")).toHaveDisplayValue("Todos os status");
    expect(queryButton("Limpar filtros")).not.toBeInTheDocument();
  });

  it("offers no clear action without a filter", async () => {
    simulateOrders([draftOrder, sentOrder]);

    openAt();

    await expectListed([draftOrder, sentOrder]);
    expect(queryButton("Limpar filtros")).not.toBeInTheDocument();
  });

  it("offers the clear action as soon as a filter is chosen", async () => {
    simulateOrders([draftOrder, sentOrder]);
    openAt();
    await expectListed([draftOrder, sentOrder]);

    await choose("Status", "Rascunho");

    await expectListed([draftOrder]);
    expect(button("Limpar filtros")).toBeInTheDocument();
  });

  it("ignores filter values that are not valid", async () => {
    const requests = simulateOrders([draftOrder]);

    openAt("/pedidos?status=UNKNOWN&customerId=abc");

    await expectListed([draftOrder]);
    expect(requests[0]?.search).toBe("");
    expect(select("Cliente")).toHaveDisplayValue("Todos os clientes");
    expect(select("Status")).toHaveDisplayValue("Todos os status");
    expect(queryButton("Limpar filtros")).not.toBeInTheDocument();
  });

  it("asks the next page with the same filters and the cursor", async () => {
    const drafts = manyOrders(25);
    const requests = simulateOrders(drafts);
    openAt(`/pedidos?customerId=${mercadoSol.id}&status=DRAFT`);
    await expectListed(drafts.slice(0, 20));

    await click(button("Carregar mais"));

    await expectListed(drafts);
    expect([...(requests[1]?.searchParams ?? [])]).toEqual([
      ["customerId", mercadoSol.id],
      ["status", "DRAFT"],
      ["cursor", cursorAfter(20)],
    ]);
  });
});

describe("customer filter options", () => {
  const both = ["Todos os clientes", "Atacado Bom Preço", "Mercado Sol"];

  afterEach(() => {
    vi.useRealTimers();
  });

  it("offers each customer of the loaded orders once, by name", async () => {
    const orders = [...manyOrders(3), sentOrder];
    simulateOrders(orders);

    openAt();

    await expectListed(orders);
    expect(optionTexts("Cliente")).toEqual(both);
    expect(
      within(select("Cliente")).getByRole("option", { name: "Mercado Sol" }),
    ).toHaveValue(mercadoSol.id);
    expect(screen.getByText(menuNote)).toBeInTheDocument();
  });

  it("does not shrink to the selected customer", async () => {
    const requests = simulateOrders([draftOrder, sentOrder]);
    openAt();
    await expectListed([draftOrder, sentOrder]);

    await choose("Cliente", "Mercado Sol");

    await expectListed([draftOrder]);
    expect(requests.at(-1)?.searchParams.get("customerId")).toBe(mercadoSol.id);
    expect(optionTexts("Cliente")).toEqual(both);
  });

  it("keeps every option after ten minutes on screen", async () => {
    // Faked before any query exists, so cache timers are faked too.
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({
      advanceTimers: (ms) => vi.advanceTimersByTime(ms),
    });
    simulateOrders([draftOrder, sentOrder]);
    openAt();
    await expectListed([draftOrder, sentOrder]);
    await user.selectOptions(select("Cliente"), "Mercado Sol");
    await expectListed([draftOrder]);

    await act(() => vi.advanceTimersByTimeAsync(10 * 60_000));

    expect(optionTexts("Cliente")).toEqual(both);
  });

  it("adds the customers of a new page in name order", async () => {
    const first = manyOrders(20);
    const next = { ...draftOrder, customer: aguaViva };
    simulateOrders([...first, next]);
    openAt();
    await expectListed(first);

    await click(button("Carregar mais"));

    await expectListed([...first, next]);
    expect(optionTexts("Cliente")).toEqual([
      "Todos os clientes",
      "Água Viva",
      "Mercado Sol",
    ]);
  });

  it("lists a selected customer that no loaded order names", async () => {
    simulateOrders([draftOrder]);

    openAt(`/pedidos?customerId=${aguaViva.id}&status=REJECTED`);

    expect(await screen.findByText(noMatches)).toBeInTheDocument();
    expect(select("Cliente")).toHaveDisplayValue("Cliente selecionado");
  });
});

describe("order list pages", () => {
  it("appends each page until the last one", async () => {
    const orders = manyOrders(45);
    simulateOrders(orders);
    openAt();

    await expectListed(orders.slice(0, 20));
    await expectAnnounced("Mostrando 20 pedidos");
    await click(button("Carregar mais"));
    await expectListed(orders.slice(0, 40));
    await expectAnnounced("Mostrando 40 pedidos");
    await click(button("Carregar mais"));

    await expectListed(orders);
    await expectAnnounced("Mostrando 45 pedidos. Não há mais pedidos.");
    expect(queryButton("Carregar mais")).not.toBeInTheDocument();
  });

  it("announces the next page and requests it once", async () => {
    const orders = manyOrders(25);
    const gate = Promise.withResolvers<void>();
    const requests = simulateOrders(orders, async (attempt) => {
      if (attempt === 2) await gate.promise;

      return undefined;
    });
    openAt();
    await expectListed(orders.slice(0, 20));
    const more = button("Carregar mais");

    await click(more);

    await expectAnnounced(loadingMoreText);
    expect(more).toBeDisabled();
    await click(more);
    expect(listedIds()).toEqual(ids(orders.slice(0, 20)));
    expect(requests).toHaveLength(2);

    gate.resolve();
    await expectListed(orders);
  });

  it("keeps the orders when the next page fails, and retries it", async () => {
    const orders = manyOrders(25);
    // The next page fails, and so does its automatic repetition.
    const requests = simulateOrders(orders, (attempt) =>
      attempt === 2 || attempt === 3 ? problem(500) : undefined,
    );
    openAt();
    await expectListed(orders.slice(0, 20));

    await click(button("Carregar mais"));

    const alert = await expectAlert(nextPageFailure);
    expect(alert).toHaveTextContent(failureReasons.server);
    expect(listedIds()).toEqual(ids(orders.slice(0, 20)));
    expectNoServerText();

    await click(button("Tentar novamente"));

    await expectListed(orders);
    expect(requests).toHaveLength(4);
    expect(requests[3]?.search).toBe(requests[1]?.search);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("says there are no more orders after a single page", async () => {
    const orders = manyOrders(3);
    simulateOrders(orders);

    openAt();

    await expectListed(orders);
    await expectAnnounced("Mostrando 3 pedidos. Não há mais pedidos.");
    expect(queryButton("Carregar mais")).not.toBeInTheDocument();
  });

  it("counts one order in the singular", async () => {
    simulateOrders([draftOrder]);

    openAt();

    await expectAnnounced("Mostrando 1 pedido. Não há mais pedidos.");
  });
});

describe("order list states", () => {
  it("announces the first load and shows nothing else yet", async () => {
    const gate = Promise.withResolvers<void>();
    simulateOrders([draftOrder], async () => {
      await gate.promise;

      return undefined;
    });

    openAt();

    await expectAnnounced(loadingText);
    expect(orderRows()).toHaveLength(0);
    expect(screen.queryByText(noOrders)).not.toBeInTheDocument();
    expect(screen.queryByText(/Mostrando/)).not.toBeInTheDocument();

    gate.resolve();
    await expectListed([draftOrder]);
  });

  it("says when the user has no order", async () => {
    simulateOrders([]);

    openAt();

    expect(await screen.findByText(noOrders)).toBeInTheDocument();
    expect(
      screen.getByText(
        "Os pedidos montados na ficha do cliente aparecem aqui.",
      ),
    ).toBeInTheDocument();
    expect(queryButton("Carregar mais")).not.toBeInTheDocument();
  });

  it("offers to clear filters that match nothing", async () => {
    simulateOrders([draftOrder]);
    const { router } = openAt("/pedidos?status=REJECTED");
    expect(await screen.findByText(noMatches)).toBeInTheDocument();
    expect(screen.queryByText(noOrders)).not.toBeInTheDocument();

    // The last one belongs to the empty result, after the filter form.
    await click(
      screen.getAllByRole("button", { name: "Limpar filtros" }).at(-1)!,
    );

    await expectListed([draftOrder]);
    expect(router.state.location.search).toBe("");
  });

  it("retries a failed load once, keeping the failure meanwhile", async () => {
    const gate = Promise.withResolvers<void>();
    // The load fails twice; the retry waits for the test.
    const requests = simulateOrders([draftOrder], async (attempt) => {
      if (attempt <= 2) return problem(500);

      await gate.promise;

      return undefined;
    });
    openAt();
    const alert = await expectAlert(loadFailure);
    expect(alert).toHaveTextContent(failureReasons.server);
    expectNoServerText();
    const retry = button("Tentar novamente");

    await click(retry);
    await click(retry);

    expect(retry).toBeInTheDocument();
    expect(retry).toHaveFocus();
    expect(retry).toHaveAttribute("aria-disabled", "true");
    expect(retry).not.toBeDisabled();
    expect(screen.getByRole("alert")).toHaveTextContent(loadFailure);
    expect(requests).toHaveLength(3);

    gate.resolve();
    await expectListed([draftOrder]);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(requests).toHaveLength(3);
  });

  it("offers no retry for a refused request", async () => {
    const requests = simulateOrders([draftOrder], failAlways(400));

    openAt("/pedidos?status=DRAFT");

    const alert = await expectAlert(loadFailure);
    // The shared text for 400 is about signing in.
    expect(alert).not.toHaveTextContent(/e-mail|senha/);
    expect(queryButton("Tentar novamente")).not.toBeInTheDocument();
    expect(
      screen.getAllByRole("button", { name: "Limpar filtros" }).length,
    ).toBeGreaterThan(0);
    expectNoServerText();
    expect(requests).toHaveLength(1);
  });

  it("sends an ended session to sign in", async () => {
    const { session } = handleSession("SELLER");
    const requests = simulateOrders([draftOrder], () => {
      session.active = false;

      return problem(401);
    });

    const router = renderAt("/pedidos");

    await waitFor(() => expect(router.state.location.pathname).toBe("/entrar"));
    expect(orderRows()).toHaveLength(0);
    expect(requests).toHaveLength(1);
  });

  it("checks the session again when the list is forbidden", async () => {
    const requests = simulateOrders([draftOrder], failAlways(403));

    const { identityRequests } = openAt();

    await waitFor(() => expect(identityRequests).toHaveLength(2));
    expect(orderRows()).toHaveLength(0);
    expect(requests).toHaveLength(1);
    expectNoServerText();
  });

  it("removes the orders when a next page is forbidden", async () => {
    const orders = manyOrders(25);
    simulateOrders(orders, (attempt) =>
      attempt > 1 ? problem(403) : undefined,
    );
    const { identityRequests } = openAt();
    await expectListed(orders.slice(0, 20));
    const checksBefore = identityRequests.length;

    await click(button("Carregar mais"));

    await waitFor(() => expect(orderRows()).toHaveLength(0));
    await waitFor(() =>
      expect(identityRequests.length).toBeGreaterThan(checksBefore),
    );
  });

  it("renders nothing of an answer outside the contract", async () => {
    simulateOrders([], () =>
      HttpResponse.json({ orders: [{ id: draftOrder.id }] }),
    );

    openAt();

    await expectAlert(loadFailure);
    expect(button("Tentar novamente")).toBeInTheDocument();
    expect(orderRows()).toHaveLength(0);
  });
});

describe("order list accessibility", () => {
  it("names the selects and the scrolling table region", async () => {
    simulateOrders([draftOrder]);

    openAt();

    await expectListed([draftOrder]);
    expect(select("Cliente")).toBeInTheDocument();
    expect(select("Status")).toBeInTheDocument();
    const region = screen.getByRole("region", { name: "Tabela de pedidos" });
    expect(region).toHaveAttribute("tabindex", "0");
    expect(within(region).getByRole("table")).toBeInTheDocument();
  });
});

describe("order tracking automatic retries", () => {
  afterEach(() => onlineManager.setOnline(true));

  it("does not repeat a list that was not found", async () => {
    const requests = simulateOrders([], failAlways(404));

    openAt();

    await expectAlert(loadFailure);
    expect(requests).toHaveLength(1);
  });

  it("repeats a server error once before showing it", async () => {
    const requests = simulateOrders([], failAlways(500));

    openAt();

    await expectAlert(loadFailure);
    expect(requests).toHaveLength(2);
  });

  it("shows the orders when the repetition succeeds", async () => {
    const requests = simulateOrders([draftOrder], (attempt) =>
      attempt === 1 ? problem(500) : undefined,
    );

    openAt();

    await expectListed([draftOrder]);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(requests).toHaveLength(2);
  });

  it("explains that an offline browser has no connection", async () => {
    simulateOrders([], () => HttpResponse.error());
    onlineManager.setOnline(false);

    openAt();

    const alert = await expectAlert(loadFailure);
    expect(alert).toHaveTextContent(failureReasons.connection);
    expect(button("Tentar novamente")).toBeInTheDocument();
    expect(screen.queryByText(loadingText)).not.toBeInTheDocument();
  });
});
