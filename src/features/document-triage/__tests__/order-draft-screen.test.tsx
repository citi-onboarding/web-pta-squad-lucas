import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Mock } from "vitest";

import { server } from "@/shared/testing/msw/server";
import { apiUrl, createTestApiClient } from "@/shared/testing/test-api-client";
import { TestProviders } from "@/shared/testing/test-providers";

import { TriageScreen } from "../components/triage-screen";
import type { TriageScreenProps } from "../components/triage-screen";
import { customer, triageResult } from "./fixtures";
import {
  candidate,
  customerCheck,
  line,
  openablePendingLines,
  openableProposal,
  openableRequestItems,
  proposal,
} from "./order-fixtures";

// Contract the Green must follow:
// - TriageScreen gets `onDraftOpened(orderId, pendingLines)`, called once the
//   draft and its items are saved; the app layer does the navigation (D4);
// - button "Abrir na montagem", disabled while the review says what is missing,
//   which is shown as text; while it runs it reads "Abrindo…" and stays disabled;
// - a failure shows one alert and keeps the review; a retry reuses the draft id;
// - the "Abrindo…" state lasts at least 500 ms, unless the user prefers reduced motion.

type DraftOpened = Mock<TriageScreenProps["onDraftOpened"]>;

const TRIAGE_URL = apiUrl("api/v1/triage");
const ORDERS_URL = apiUrl("api/v1/orders");
const ORDER_ID = "40000000-0000-4000-8000-000000000001";
const ITEMS_URL = apiUrl(`api/v1/orders/${ORDER_ID}/items`);
const OPEN = "Abrir na montagem";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const MESSAGES = {
  inactiveCustomer: "O cliente não está ativo. O rascunho não foi criado.",
  inactiveProduct:
    "O rascunho foi criado sem os itens, que foram recusados. Analise o documento de novo: a nova tentativa usa o mesmo rascunho.",
  notEditable:
    "O rascunho foi criado, mas já não aceita alterações. Confira-o em Meus pedidos.",
  notInPortfolio:
    "Cliente não encontrado na sua carteira. O rascunho não foi criado.",
  generic: "Não foi possível abrir o rascunho. Tente novamente.",
};

type Seen = { method: string; path: string; body: unknown };

const seen: Seen[] = [];

function trackRequests() {
  server.events.on("request:start", async ({ request }) => {
    const text = await request.clone().text();

    seen.push({
      method: request.method,
      path: new URL(request.url).pathname,
      body: text && text.startsWith("{") ? JSON.parse(text) : null,
    });
  });
}

const calls = (method: string, path: string) =>
  seen.filter((request) => request.method === method && request.path === path);
const creations = () => calls("POST", "/api/v1/orders");
const replacements = () => calls("PUT", `/api/v1/orders/${ORDER_ID}/items`);

function answerOrders(
  overrides: {
    post?: () => Response | Promise<Response>;
    put?: () => Response | Promise<Response>;
  } = {},
) {
  server.use(
    http.post(
      ORDERS_URL,
      overrides.post ??
        (() => HttpResponse.json({ id: ORDER_ID }, { status: 201 })),
    ),
    http.put(
      ITEMS_URL,
      overrides.put ?? (() => HttpResponse.json({ id: ORDER_ID, items: [] })),
    ),
  );
}

const failure = (status: number) => () =>
  HttpResponse.json({ status }, { status });

afterEach(() => {
  server.events.removeAllListeners();
  seen.length = 0;
  Reflect.deleteProperty(window, "matchMedia");
});

function orderResult(orderProposal: unknown, overrides = {}) {
  return { ...triageResult, orderProposal, ...overrides };
}

async function showResult(
  body: unknown = orderResult(openableProposal),
  props: { onDraftOpened?: DraftOpened } = {},
) {
  const onDraftOpened =
    props.onDraftOpened ?? vi.fn<TriageScreenProps["onDraftOpened"]>();
  const onUnauthorized = vi.fn();

  server.use(http.post(TRIAGE_URL, () => HttpResponse.json(body as object)));
  render(
    <TestProviders>
      <TriageScreen
        apiClient={createTestApiClient()}
        onDraftOpened={onDraftOpened}
        onUnauthorized={onUnauthorized}
      />
    </TestProviders>,
  );
  await userEvent
    .setup()
    .upload(
      document.querySelector<HTMLInputElement>('input[type="file"]')!,
      new File(["%PDF-1.7 test"], "order.pdf", { type: "application/pdf" }),
    );
  await userEvent
    .setup()
    .click(screen.getByRole("button", { name: "Enviar para triagem" }));
  await screen.findByText(triageResult.reason);
  trackRequests();

  return { onDraftOpened, onUnauthorized };
}

const openButton = () => screen.getByRole("button", { name: OPEN });
const click = (element: HTMLElement) => userEvent.setup().click(element);
const alertText = async () => (await screen.findByRole("alert")).textContent;

// Intl, hold, and other timers are real here: a short wait is enough for the requests.
async function opened(onDraftOpened: DraftOpened) {
  await waitFor(() => expect(onDraftOpened).toHaveBeenCalled(), {
    timeout: 3000,
  });
}

describe("opening conditions on the screen", () => {
  it("offers the button enabled for an active confirmed customer", async () => {
    await showResult();

    expect(openButton()).toBeEnabled();
  });

  it.each([
    [
      "the customer is not chosen",
      orderResult(
        {
          ...openableProposal,
          customerChecks: [
            customerCheck("00000000-0000-4000-8000-000000000001"),
            customerCheck("00000000-0000-4000-8000-000000000002"),
          ],
        },
        {
          customer: {
            outcome: "needs_choice",
            match: null,
            options: [customer(1), customer(2)],
          },
        },
      ),
      "Escolha o cliente.",
    ],
    [
      "the customer is not active",
      orderResult(
        proposal({
          ...openableProposal,
          customerChecks: [
            customerCheck("00000000-0000-4000-8000-000000000001", {
              status: "BLOCKED",
            }),
          ],
        }),
      ),
      "Cliente não ativo: o pedido não pode ser criado.",
    ],
    [
      "a sum is not confirmed",
      orderResult(
        proposal({
          lines: [
            line({ quantity: 60, candidates: [candidate("P00047")] }),
            line({ quantity: 40, candidates: [candidate("P00047")] }),
          ],
        }),
      ),
      "Confirme as somas dos produtos repetidos.",
    ],
  ])(
    "blocks the button and says what is missing when %s",
    async (_, body, text) => {
      await showResult(body);

      expect(openButton()).toBeDisabled();
      expect(
        screen.getByRole("region", { name: "Rascunho do pedido" }),
      ).toHaveTextContent(text);
    },
  );

  it("makes no request when a blocked button is clicked", async () => {
    await showResult(
      orderResult(
        proposal({
          ...openableProposal,
          customerChecks: [
            customerCheck("00000000-0000-4000-8000-000000000001", {
              status: "BLOCKED",
            }),
          ],
        }),
      ),
    );

    await click(openButton());

    expect(seen).toEqual([]);
  });

  it("offers the customer that was chosen", async () => {
    answerOrders();
    const { onDraftOpened } = await showResult(
      orderResult(
        {
          ...openableProposal,
          customerChecks: [
            customerCheck("00000000-0000-4000-8000-000000000001"),
            customerCheck("00000000-0000-4000-8000-000000000002"),
          ],
        },
        {
          customer: {
            outcome: "needs_choice",
            match: null,
            options: [customer(1), customer(2)],
          },
        },
      ),
    );

    const customers = screen.getByRole("group", { name: "Escolha o cliente" });
    await click(within(customers).getAllByRole("radio")[1]!);
    await click(openButton());
    await opened(onDraftOpened);

    expect(creations()[0]?.body).toMatchObject({
      customerId: "00000000-0000-4000-8000-000000000002",
    });
  });
});

describe("opening the draft", () => {
  it("creates the draft, saves the reviewed items, and reports the order and the pending lines", async () => {
    answerOrders();
    const { onDraftOpened } = await showResult();

    await click(openButton());
    await opened(onDraftOpened);

    expect(creations()).toHaveLength(1);
    expect(creations()[0]?.body).toEqual({
      draftId: expect.stringMatching(UUID),
      customerId: "00000000-0000-4000-8000-000000000001",
    });
    expect(replacements()).toHaveLength(1);
    expect(replacements()[0]?.body).toEqual({ items: openableRequestItems });
    expect(seen.map(({ method }) => method)).toEqual(["POST", "PUT"]);
    expect(onDraftOpened).toHaveBeenCalledTimes(1);
    expect(onDraftOpened).toHaveBeenCalledWith(ORDER_ID, openablePendingLines);
  });

  it("never sends anything to the ERP", async () => {
    answerOrders();
    const { onDraftOpened } = await showResult();

    await click(openButton());
    await opened(onDraftOpened);

    expect(seen.filter(({ path }) => path.endsWith("/send"))).toEqual([]);
  });

  it("creates the draft without an items request when every line is left out", async () => {
    answerOrders();
    const { onDraftOpened } = await showResult(
      orderResult(
        proposal({
          lines: [
            line({ status: "not_found", quantity: null, candidates: [] }),
          ],
        }),
      ),
    );

    await click(openButton());
    await opened(onDraftOpened);

    expect(creations()).toHaveLength(1);
    expect(replacements()).toHaveLength(0);
    expect(onDraftOpened).toHaveBeenCalledWith(ORDER_ID, [
      expect.objectContaining({ lineNumber: 1, status: "not_found" }),
    ]);
  });

  it("reports no pending line when every line entered the draft", async () => {
    answerOrders();
    const { onDraftOpened } = await showResult(
      orderResult(
        proposal({
          ...openableProposal,
          lines: [openableProposal.lines[0]!],
        }),
      ),
    );

    await click(openButton());
    await opened(onDraftOpened);

    expect(onDraftOpened).toHaveBeenCalledWith(ORDER_ID, []);
  });

  it("creates only one draft on a double click", async () => {
    answerOrders({
      post: async () => {
        await delay(50);

        return HttpResponse.json({ id: ORDER_ID }, { status: 201 });
      },
    });
    const { onDraftOpened } = await showResult();

    await userEvent.setup().dblClick(openButton());
    await opened(onDraftOpened);

    expect(creations()).toHaveLength(1);
    expect(onDraftOpened).toHaveBeenCalledTimes(1);
  });
});

describe("progress", () => {
  it("shows Abrindo… with the button disabled while the requests run", async () => {
    answerOrders({
      post: async () => {
        await delay(100);

        return HttpResponse.json({ id: ORDER_ID }, { status: 201 });
      },
    });
    const { onDraftOpened } = await showResult();

    await click(openButton());

    const busy = await screen.findByRole("button", { name: "Abrindo…" });

    expect(busy).toBeDisabled();
    await opened(onDraftOpened);
  });

  it("keeps Abrindo… for at least one animation cycle after a fast answer", async () => {
    answerOrders();
    const { onDraftOpened } = await showResult();
    const startedAt = performance.now();

    await click(openButton());
    await waitFor(() => expect(replacements()).toHaveLength(1));

    expect(screen.getByRole("button", { name: "Abrindo…" })).toBeDisabled();
    expect(onDraftOpened).not.toHaveBeenCalled();

    await opened(onDraftOpened);

    expect(performance.now() - startedAt).toBeGreaterThanOrEqual(500);
  });

  it("skips the hold when the user prefers reduced motion", async () => {
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      writable: true,
      value: (query: string) => ({
        matches: query === "(prefers-reduced-motion: reduce)",
      }),
    });
    answerOrders();
    const { onDraftOpened } = await showResult();
    const startedAt = performance.now();

    await click(openButton());
    await opened(onDraftOpened);

    expect(performance.now() - startedAt).toBeLessThan(400);
  });
});

describe("failures", () => {
  it.each([
    ["409 on the creation", { post: failure(409) }, MESSAGES.inactiveCustomer],
    ["400 on the items", { put: failure(400) }, MESSAGES.inactiveProduct],
    ["409 on the items", { put: failure(409) }, MESSAGES.notEditable],
    ["404 on the creation", { post: failure(404) }, MESSAGES.notInPortfolio],
    ["500 on the creation", { post: failure(500) }, MESSAGES.generic],
    ["500 on the items", { put: failure(500) }, MESSAGES.generic],
    [
      "a network failure",
      { post: () => HttpResponse.error() },
      MESSAGES.generic,
    ],
  ])("shows the text of %s and keeps the review", async (_, handlers, text) => {
    answerOrders(handlers);
    const { onDraftOpened } = await showResult();

    await click(openButton());

    expect(await alertText()).toBe(text);
    expect(onDraftOpened).not.toHaveBeenCalled();
    expect(
      screen.getByRole("region", { name: "Rascunho do pedido" }),
    ).toBeInTheDocument();
    expect(openButton()).toBeEnabled();
  });

  it("never shows the text of the server", async () => {
    answerOrders({
      post: () =>
        HttpResponse.json(
          { status: 500, detail: "SERVER DETAIL" },
          { status: 500 },
        ),
    });
    await showResult();

    await click(openButton());
    await alertText();

    expect(document.body).not.toHaveTextContent("SERVER DETAIL");
  });

  it("asks the app to check the session on a 401", async () => {
    answerOrders({ post: failure(401) });
    const { onUnauthorized, onDraftOpened } = await showResult();

    await click(openButton());

    await waitFor(() => expect(onUnauthorized).toHaveBeenCalledTimes(1));
    expect(onDraftOpened).not.toHaveBeenCalled();
    // The session is handled elsewhere: no failure message is added.
    expect(screen.queryByRole("alert")).toBeNull();
    expect(document.body).not.toHaveTextContent(MESSAGES.generic);
  });

  it("asks the app to check the session on a 401 of the items request", async () => {
    answerOrders({ put: failure(401) });
    const { onUnauthorized, onDraftOpened } = await showResult();

    await click(openButton());

    await waitFor(() => expect(onUnauthorized).toHaveBeenCalledTimes(1));
    expect(onDraftOpened).not.toHaveBeenCalled();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("reuses the same draft id when the items request failed on the network", async () => {
    answerOrders({ put: () => HttpResponse.error() });
    const { onDraftOpened } = await showResult();

    await click(openButton());
    await alertText();

    answerOrders();
    await click(openButton());
    await opened(onDraftOpened);

    const [first, second] = creations().map(({ body }) => body);

    expect(creations()).toHaveLength(2);
    expect(second).toEqual(first);
    expect(replacements()).toHaveLength(2);
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("review fixes", () => {
  const fileInput = () =>
    document.querySelector<HTMLInputElement>('input[type="file"]')!;
  const reanalyze = () => screen.getByRole("button", { name: "Reanalisar" });

  it("blocks the file choice and Reanalisar while the draft opens, and frees them after a failure", async () => {
    answerOrders({
      post: async () => {
        await delay(150);

        return HttpResponse.json({ status: 500 }, { status: 500 });
      },
    });
    await showResult();

    expect(fileInput()).toBeEnabled();
    expect(reanalyze()).toBeEnabled();

    await click(openButton());
    await screen.findByRole("button", { name: "Abrindo…" });

    expect(fileInput()).toBeDisabled();
    expect(reanalyze()).toBeDisabled();

    await alertText();

    expect(fileInput()).toBeEnabled();
    expect(reanalyze()).toBeEnabled();
  });

  it("keeps the draft id of a draft created without its items when the document is analyzed again", async () => {
    answerOrders({ put: failure(400) });
    const { onDraftOpened } = await showResult();

    await click(openButton());
    expect(await alertText()).toBe(MESSAGES.inactiveProduct);

    await click(reanalyze());
    answerOrders();
    await click(await screen.findByRole("button", { name: OPEN }));
    await opened(onDraftOpened);

    const [first, second] = creations().map(({ body }) => body);

    expect(creations()).toHaveLength(2);
    expect(second).toEqual(first);
  });

  it("uses a new draft id when the customer changes after a failure", async () => {
    answerOrders({ put: failure(500) });
    const { onDraftOpened } = await showResult(
      orderResult(
        {
          ...openableProposal,
          customerChecks: [
            customerCheck("00000000-0000-4000-8000-000000000001"),
            customerCheck("00000000-0000-4000-8000-000000000002"),
          ],
        },
        {
          customer: {
            outcome: "needs_choice",
            match: null,
            options: [customer(1), customer(2)],
          },
        },
      ),
    );

    const customers = screen.getByRole("group", { name: "Escolha o cliente" });
    await click(within(customers).getAllByRole("radio")[0]!);
    await click(openButton());
    await alertText();

    answerOrders();
    await click(within(customers).getAllByRole("radio")[1]!);
    await click(openButton());
    await opened(onDraftOpened);

    const [first, second] = creations().map(({ body }) => body) as {
      draftId: string;
      customerId: string;
    }[];

    expect(creations()).toHaveLength(2);
    expect(first).toMatchObject({
      customerId: "00000000-0000-4000-8000-000000000001",
    });
    expect(second).toMatchObject({
      customerId: "00000000-0000-4000-8000-000000000002",
    });
    expect(second?.draftId).toMatch(UUID);
    expect(second?.draftId).not.toBe(first?.draftId);
  });
});
