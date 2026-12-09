import { onlineManager } from "@tanstack/react-query";
import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  ana,
  draftDetail,
  draftOrder,
  sentDetail,
  sentOrder,
} from "@/features/orders/__tests__/tracked-order-fixtures";
import type {
  TrackedDetail,
  TrackedStatus,
} from "@/features/orders/__tests__/tracked-order-fixtures";
import {
  problem,
  trackedOrdersApi,
} from "@/features/orders/__tests__/tracked-order-handlers";
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";
import { apiUrl } from "@/shared/testing/test-api-client";

import {
  buildUser,
  failureReasons,
  handleIdentity,
  handleSession,
  renderAt,
} from "./testing/router-harness";

const loadingText = "Carregando pedido…";
const unavailable =
  "Este pedido está indisponível ou você não tem acesso a ele.";
const loadFailure = "Não foi possível carregar o pedido.";
const noHistory = "Este pedido ainda não tem histórico de status.";
const totalsDiffer =
  "O total do pedido é o valor aceito pelo ERP, que difere do total salvo no portal.";
const noAccess = "Você não tem acesso a esta página";
const backText = "Voltar aos pedidos";
const missingId = "79999999-0000-4000-8000-000000000000";

const pathOf = (id: string) => `/pedidos/${id}`;

// A draft with items, so that its table and summary can be read.
const filledDraft: TrackedDetail = {
  ...draftDetail,
  totalCents: 10000,
  reviewedTotalCents: 10000,
  items: sentDetail.items,
};

// Answers an attempt in place of the simulated API, or lets it through.
type Intercept = (
  attempt: number,
) => Response | undefined | Promise<Response | undefined>;

// Records every detail request, whoever answers it.
function simulateOrder(detail: TrackedDetail, intercept?: Intercept) {
  const requests: URL[] = [];
  server.use(
    http.get(apiUrl("api/v1/orders/mine/:id"), ({ request }) => {
      requests.push(new URL(request.url));

      return intercept?.(requests.length);
    }),
    ...trackedOrdersApi({
      orders: [draftOrder, sentOrder],
      details: [detail],
    }).handlers,
  );

  return requests;
}

function openAt(path: string, role = "SELLER") {
  const identityRequests = handleIdentity(() =>
    HttpResponse.json(buildUser(role)),
  );
  const queryClient = createQueryClient();
  const router = renderAt(path, queryClient);

  return { router, identityRequests, queryClient };
}

const mainText = () => document.querySelector("main")?.textContent ?? "";

async function expectText(text: string) {
  await waitFor(() => expect(mainText()).toContain(text));
}

// The order is on screen once its customer is.
const expectLoaded = (detail: TrackedDetail) =>
  expectText(detail.customer.name);

async function openOrder(detail: TrackedDetail) {
  const requests = simulateOrder(detail);
  const opened = openAt(pathOf(detail.id));
  await expectLoaded(detail);

  return { ...opened, requests };
}

function expectNoOrderData() {
  const text = mainText();

  for (const value of [
    "Atacado Bom Preço",
    "C0205",
    "4321",
    "R$",
    "Sample Soap",
    ana.name,
  ]) {
    expect(text).not.toContain(value);
  }
}

function expectNoServerText() {
  expect(screen.queryByText(/Server text|SERVER DETAIL/)).toBeNull();
}

// A summary entry: its label and its value share one wrapper. Looked up in
// the summary only, since the items' total row may repeat a label.
const entry = (label: string) =>
  within(document.querySelector("main dl") as HTMLElement).getByText(label)
    .parentElement;

const itemsTable = () => screen.getByRole("table");

// The rows of the items, without the header and the total row.
const itemRows = () =>
  within(itemsTable().querySelector("tbody") as HTMLElement).getAllByRole(
    "row",
  );

// The row that closes the items table; it must be there.
function totalRow() {
  const row = itemsTable().querySelector("tfoot tr");
  expect(row).toBeInstanceOf(HTMLTableRowElement);

  return row as HTMLTableRowElement;
}

const cellTexts = (row: Element) =>
  [...row.children].map((cell) => cell.textContent?.replace(/\s+/g, " "));

const historyEntries = () => [
  ...(document.querySelector("main ol")?.children ?? []),
];

const button = (name: string) => screen.getByRole("button", { name });
const backLink = () => screen.getByRole("link", { name: backText });

async function click(element: Element) {
  await userEvent.setup().click(element);
}

const originalTimezone = process.env.TZ;

// A browser zone other than São Paulo, so that the fixed zone shows.
beforeEach(() => {
  process.env.TZ = "UTC";
});

afterEach(() => {
  if (originalTimezone === undefined) {
    delete process.env.TZ;
  } else {
    process.env.TZ = originalTimezone;
  }
  onlineManager.setOnline(true);
});

describe("order detail content", () => {
  it.each(["SELLER", "MANAGER"])("shows a %s the order", async (role) => {
    const requests = simulateOrder(sentDetail);

    openAt(pathOf(sentDetail.id), role);

    await expectLoaded(sentDetail);
    expect(
      screen.getByRole("heading", { level: 1, name: "Pedido 70000000" }),
    ).toBeInTheDocument();
    expect(requests).toHaveLength(1);
  });

  it("shows the header and summary of a sent order", async () => {
    await openOrder(sentDetail);

    const heading = screen.getByRole("heading", {
      level: 1,
      name: "Pedido 70000000",
    });
    // The status sits beside the heading; the history repeats it.
    expect(heading.parentElement).toHaveTextContent("Enviado ao ERP");
    expect(screen.getAllByText("Enviado ao ERP")).toHaveLength(2);
    expect(mainText()).toContain("Atacado Bom Preço · C0205");
    expect(mainText()).not.toContain("Cliente C0205");
    expect(entry("Criado em")).toHaveTextContent("04/12/2026");
    expect(entry("Criado em")).toHaveTextContent("às 15:00");
    expect(entry("Número no ERP")).toHaveTextContent("4321");
    expect(entry("Total do pedido")).toHaveTextContent(/R\$\s*105,00/);
    expect(entry("Total do pedido")).toHaveTextContent(
      /Total salvo no portal: R\$\s*100,00/,
    );
    expect(screen.getByText(totalsDiffer)).toBeInTheDocument();
  });

  it("shows the total returned, not one computed from the items", async () => {
    await openOrder({ ...sentDetail, totalCents: 99999 });

    expect(entry("Total do pedido")).toHaveTextContent(/R\$\s*999,99/);
  });

  it("shows one total when the saved one is the same", async () => {
    await openOrder({ ...sentDetail, reviewedTotalCents: 10500 });

    expect(entry("Total do pedido")).toHaveTextContent(/R\$\s*105,00/);
    expect(mainText()).not.toContain("Total salvo no portal");
    expect(screen.queryByText(totalsDiffer)).not.toBeInTheDocument();
    expect(cellTexts(totalRow())).toEqual(["Total do pedido", "R$ 105,00"]);
  });

  it("closes the items with the saved total when the ERP total differs", async () => {
    await openOrder(sentDetail);

    expect(cellTexts(totalRow())).toEqual([
      "Total salvo no portal",
      "R$ 100,00",
    ]);
  });

  it("titles the items block with its count", async () => {
    await openOrder(sentDetail);

    expect(
      screen.getByRole("heading", { level: 2, name: "Itens" }),
    ).toBeInTheDocument();
    expect(screen.getByText("2 itens")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: "Histórico de status" }),
    ).toBeInTheDocument();
  });

  it("lists the items in server order, with the amounts returned", async () => {
    const [soap, sponge] = sentDetail.items;
    await openOrder({
      ...sentDetail,
      // Neither subtotal is quantity times unit price.
      items: [
        { ...sponge!, quantity: 1200, subtotalCents: 479999 },
        { ...soap!, subtotalCents: 5999 },
      ],
    });
    const rows = itemRows();

    expect(
      within(itemsTable().querySelector("thead") as HTMLElement)
        .getAllByRole("columnheader")
        .map((cell) => cell.textContent),
    ).toEqual([
      "Código",
      "Produto",
      "Quantidade",
      "Preço unitário",
      "Subtotal",
    ]);
    expect(rows.map(cellTexts)).toEqual([
      ["P0099", "Sample Sponge", "1.200 CX", "R$ 4,00", "R$ 4.799,99"],
      ["P0042", "Sample Soap", "12 UN", "R$ 5,00", "R$ 59,99"],
    ]);
    // Whether a product is still active is not shown.
    expect(mainText()).not.toMatch(/inativ/i);
  });

  it("opens a draft from the list as the same detail", async () => {
    const requests = simulateOrder(filledDraft);
    const { router } = openAt("/pedidos");

    // Both listed orders share the short ID; the address tells them apart.
    const links = await screen.findAllByRole("link", {
      name: "Pedido 70000000",
    });
    await click(
      links.find(
        (link) => link.getAttribute("href") === pathOf(filledDraft.id),
      )!,
    );

    await expectText("Pedido 70000000");
    await expectLoaded(filledDraft);
    await waitFor(() => expect(screen.getByRole("table")).toBeInTheDocument());
    expect(router.state.location.pathname).toBe(pathOf(filledDraft.id));
    expect(screen.getByText("Rascunho")).toBeInTheDocument();
    expect(entry("Número no ERP")).toHaveTextContent("—");
    expect(entry("Número no ERP")).toHaveTextContent("Sem número no ERP");
    expect(requests).toHaveLength(1);
    // Nothing edits or sends: the way back is the only action.
    const main = within(screen.getByRole("main"));
    expect(main.queryAllByRole("button")).toHaveLength(0);
    expect(main.queryAllByRole("textbox")).toHaveLength(0);
    expect(
      main.getAllByRole("link").map((link) => link.getAttribute("href")),
    ).toEqual(["/pedidos"]);
  });

  it("goes back to the list", async () => {
    const { router } = await openOrder(sentDetail);

    await click(backLink());

    expect(router.state.location.pathname).toBe("/pedidos");
    expect(
      await screen.findByRole("heading", { name: "Meus pedidos" }),
    ).toBeInTheDocument();
  });
});

describe("order status history", () => {
  it("lists the entries from creation to acceptance", async () => {
    await openOrder(sentDetail);
    const entries = historyEntries();

    expect(entries).toHaveLength(3);
    for (const [index, texts] of [
      ["Rascunho", "04/12/2026 15:00"],
      ["Enviando", "04/12/2026 15:04", "Envio iniciado"],
      ["Enviado ao ERP", "04/12/2026 15:05", "Aceito pelo ERP"],
    ].entries()) {
      for (const text of [...texts, "Responsável: Ana Souza"]) {
        expect(entries[index]).toHaveTextContent(text);
      }
    }
    expect(entries[0]).not.toHaveTextContent(/Envio|Aceito/);
  });

  it("words each known reason, keeping the server order", async () => {
    const reasons: [string, TrackedStatus, string][] = [
      ["order-send-uncertain", "SEND_ERROR", "Envio não confirmado pelo ERP"],
      ["order-send-unavailable", "SEND_ERROR", "ERP indisponível"],
      ["order-erp-refused", "REJECTED", "Recusado pelo ERP"],
      ["order-items-invalid", "SEND_ERROR", "Itens recusados"],
      ["order-price-changed", "DRAFT", "Preços alterados no ERP"],
      ["order-credit-blocked", "CREDIT_BLOCKED", "Bloqueado pelo crédito"],
      ["erp-accepted", "SENT_TO_ERP", "Aceito pelo ERP"],
      ["send-started", "SENDING", "Envio iniciado"],
    ];
    await openOrder({
      ...sentDetail,
      // Later entries are older: the screen must not sort them.
      history: reasons.map(([reason, nextStatus], index) => ({
        occurredAt: `2026-12-04T1${8 - index}:00:00+00:00`,
        previousStatus: "SENDING",
        nextStatus,
        reason,
        actor: { id: ana.id, name: `Pessoa ${index + 1}` },
      })),
    });
    const entries = historyEntries();

    expect(entries).toHaveLength(reasons.length);
    reasons.forEach(([code, , text], index) => {
      expect(entries[index]).toHaveTextContent(text);
      expect(entries[index]).toHaveTextContent(
        `Responsável: Pessoa ${index + 1}`,
      );
      expect(entries[index]).not.toHaveTextContent(code);
    });
  });

  it("shows no text for a reason it does not know", async () => {
    await openOrder({
      ...sentDetail,
      history: [
        {
          occurredAt: "2026-12-04T18:04:00.000Z",
          previousStatus: "DRAFT",
          nextStatus: "AWAITING_FINANCE",
          reason: "brand-new-code",
          actor: ana,
        },
      ],
    });
    const [only] = historyEntries();

    expect(only).toHaveTextContent("Aguardando financeiro");
    expect(only).toHaveTextContent("04/12/2026 15:04");
    expect(only).toHaveTextContent("Responsável: Ana Souza");
    expect(mainText()).not.toContain("brand-new-code");
  });

  it("says when there is no history", async () => {
    await openOrder({ ...sentDetail, history: [] });

    expect(screen.getByText(noHistory)).toBeInTheDocument();
    expect(historyEntries()).toHaveLength(0);
    expect(entry("Total do pedido")).toHaveTextContent(/R\$\s*105,00/);
    expect(screen.getByRole("table")).toHaveTextContent("Sample Soap");
  });
});

describe("order detail states", () => {
  it("announces the load and shows no order data yet", async () => {
    const gate = Promise.withResolvers<void>();
    simulateOrder(sentDetail, async () => {
      await gate.promise;

      return undefined;
    });

    openAt(pathOf(sentDetail.id));

    await waitFor(() =>
      expect(
        screen.queryAllByRole("status").map((region) => region.textContent),
      ).toContain(loadingText),
    );
    expectNoOrderData();

    gate.resolve();
    await expectLoaded(sentDetail);
    expect(screen.queryByText(loadingText)).not.toBeInTheDocument();
  });

  it("shows one screen for a missing order and another user's", async () => {
    const otherUsers = "78888888-0000-4000-8000-000000000000";
    const requests = simulateOrder(sentDetail, (attempt) =>
      attempt === 1
        ? problem(404)
        : HttpResponse.json(
            { title: "Not Found", status: 404, detail: "SERVER DETAIL" },
            { status: 404 },
          ),
    );
    const { router } = openAt(pathOf(missingId));
    await expectText(unavailable);
    const missing = mainText();
    expectNoOrderData();

    await act(() => router.navigate(pathOf(otherUsers)));

    await waitFor(() => expect(requests).toHaveLength(2));
    await expectText(unavailable);
    expect(mainText()).toBe(missing);
    expectNoServerText();
    expect(backLink()).toHaveAttribute("href", "/pedidos");
    expect(
      screen.queryByRole("button", { name: "Tentar novamente" }),
    ).not.toBeInTheDocument();
    // A 404 is not requested again.
    expect(requests).toHaveLength(2);
  });

  it("goes back to the list from an unavailable order", async () => {
    simulateOrder(sentDetail);
    const { router } = openAt(pathOf(missingId));
    await expectText(unavailable);

    await click(backLink());

    expect(router.state.location.pathname).toBe("/pedidos");
  });

  it.each(["abc", "70000000-0000-4000-8000-00000000000"])(
    "shows the unavailable screen for the ID %s without a request",
    async (id) => {
      const requests = simulateOrder(sentDetail);

      openAt(pathOf(id));

      await expectText(unavailable);
      expect(backLink()).toHaveAttribute("href", "/pedidos");
      expect(requests).toHaveLength(0);
    },
  );

  it("retries a failed load once, keeping the failure meanwhile", async () => {
    const gate = Promise.withResolvers<void>();
    // The load fails twice; the retry waits for the test.
    const requests = simulateOrder(sentDetail, async (attempt) => {
      if (attempt <= 2) return problem(500);

      await gate.promise;

      return undefined;
    });
    openAt(pathOf(sentDetail.id));
    await expectText(loadFailure);
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent(loadFailure);
    expect(alert).toHaveTextContent(failureReasons.server);
    expectNoServerText();
    expect(requests).toHaveLength(2);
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
    await expectLoaded(sentDetail);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(requests).toHaveLength(3);
  });

  it("explains that an offline browser has no connection", async () => {
    simulateOrder(sentDetail, () => HttpResponse.error());
    onlineManager.setOnline(false);

    openAt(pathOf(sentDetail.id));

    await expectText(loadFailure);
    expect(screen.getByRole("alert")).toHaveTextContent(
      failureReasons.connection,
    );
    expect(button("Tentar novamente")).toBeInTheDocument();
    expect(screen.queryByText(loadingText)).not.toBeInTheDocument();
  });

  it("renders nothing of an answer outside the contract", async () => {
    simulateOrder(sentDetail, () =>
      HttpResponse.json({ ...sentDetail, status: "UNKNOWN" }),
    );

    openAt(pathOf(sentDetail.id));

    await expectText(loadFailure);
    expect(button("Tentar novamente")).toBeInTheDocument();
    expectNoOrderData();
  });

  it("offers no retry for a refused request", async () => {
    const requests = simulateOrder(sentDetail, () => problem(400));

    openAt(pathOf(sentDetail.id));

    await expectText(loadFailure);
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent(loadFailure);
    // The shared text for 400 is about signing in.
    expect(alert).not.toHaveTextContent(/e-mail|senha/);
    expect(
      screen.queryByRole("button", { name: "Tentar novamente" }),
    ).not.toBeInTheDocument();
    expectNoOrderData();
    expectNoServerText();
    expect(requests).toHaveLength(1);
  });

  it("sends an ended session to sign in", async () => {
    const { session } = handleSession("SELLER");
    const requests = simulateOrder(sentDetail, () => {
      session.active = false;

      return problem(401);
    });

    const router = renderAt(pathOf(sentDetail.id));

    await waitFor(() => expect(router.state.location.pathname).toBe("/entrar"));
    expect(requests).toHaveLength(1);
  });

  it("checks the session again when the order is forbidden", async () => {
    const requests = simulateOrder(sentDetail, () => problem(403));

    const { identityRequests } = openAt(pathOf(sentDetail.id));

    await waitFor(() => expect(identityRequests).toHaveLength(2));
    expectNoOrderData();
    expectNoServerText();
    expect(requests).toHaveLength(1);
  });

  it.each([
    [403, noAccess],
    [404, unavailable],
  ])(
    "removes a loaded order when it is read again with %i",
    async (status, message) => {
      const requests = simulateOrder(sentDetail, (attempt) =>
        attempt > 1 ? problem(status) : undefined,
      );
      const { queryClient } = openAt(pathOf(sentDetail.id));
      await expectLoaded(sentDetail);

      await act(() =>
        queryClient.refetchQueries({ queryKey: ["orders", "mine"] }),
      );

      expect(requests).toHaveLength(2);
      await expectText(message);
      expectNoOrderData();
    },
  );

  // Reads the order again, holding the answer until the test releases it.
  async function readAgainHeld(
    queryClient: ReturnType<typeof createQueryClient>,
    requests: URL[],
  ) {
    const sent = requests.length;
    let finished = Promise.resolve();
    act(() => {
      finished = queryClient.refetchQueries({ queryKey: ["orders", "mine"] });
    });
    await waitFor(() => expect(requests).toHaveLength(sent + 1));
    // Lets the screen react to the request in flight.
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)));

    return () => finished;
  }

  function expectOnlyUnavailable() {
    expect(mainText()).toContain(unavailable);
    expect(mainText()).not.toContain(loadFailure);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expectNoOrderData();
  }

  // Regression: a re-read clears the error of a query without data.
  it("stays unavailable while a missing order is read again", async () => {
    const gate = Promise.withResolvers<void>();
    const requests = simulateOrder(sentDetail, async (attempt) => {
      if (attempt > 1) await gate.promise;

      return problem(404);
    });
    const { queryClient } = openAt(pathOf(sentDetail.id));
    await expectText(unavailable);

    const finished = await readAgainHeld(queryClient, requests);

    expectOnlyUnavailable();
    gate.resolve();
    await act(finished);
    expectOnlyUnavailable();
  });

  it("stays unavailable while a removed order is read again", async () => {
    const gate = Promise.withResolvers<void>();
    const requests = simulateOrder(sentDetail, async (attempt) => {
      if (attempt === 1) return undefined;

      if (attempt > 2) await gate.promise;

      return problem(404);
    });
    const { queryClient } = openAt(pathOf(sentDetail.id));
    await expectLoaded(sentDetail);
    await act(() =>
      queryClient.refetchQueries({ queryKey: ["orders", "mine"] }),
    );
    await expectText(unavailable);

    const finished = await readAgainHeld(queryClient, requests);

    expectOnlyUnavailable();
    gate.resolve();
    await act(finished);
    expectOnlyUnavailable();
  });

  // Characterization: written after the code, it records the decision that
  // only 401, 403 and 404 remove a loaded order.
  it.each([
    ["a server error", () => problem(500), true],
    ["a lost connection offline", () => HttpResponse.error(), false],
  ])(
    "keeps a loaded order without notice when read again gets %s",
    async (_failure, respond, online) => {
      const requests = simulateOrder(sentDetail, (attempt) =>
        attempt > 1 ? respond() : undefined,
      );
      const { queryClient } = openAt(pathOf(sentDetail.id));
      await expectLoaded(sentDetail);
      onlineManager.setOnline(online);

      await act(() =>
        queryClient.refetchQueries({ queryKey: ["orders", "mine"] }),
      );

      // The read and its one automatic repetition.
      expect(requests).toHaveLength(3);
      expect(mainText()).toContain(sentDetail.customer.name);
      expect(screen.getByRole("table")).toHaveTextContent("Sample Soap");
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      expect(mainText()).not.toContain(loadFailure);
    },
  );

  it.each(["FINANCE", "ADMIN"])(
    "refuses an order to %s without a request, whatever the ID",
    async (role) => {
      const requests = simulateOrder(sentDetail);
      const { router } = openAt(pathOf(sentDetail.id), role);
      await expectText(noAccess);

      await act(() => router.navigate(pathOf("abc")));

      await expectText(noAccess);
      expect(mainText()).not.toContain(unavailable);
      expectNoOrderData();
      expect(requests).toHaveLength(0);
    },
  );
});
