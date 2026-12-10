// Change s3-09-web-customer-refresh: refresh the customer card from the ERP.
// Real routes with a simulated API. Customers and amounts are invented.
// Vitest runs in America/Maceio (UTC-03:00): 15:30Z is 12:30.
import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";

import { server } from "@/shared/testing/msw/server";
import { apiUrl } from "@/shared/testing/test-api-client";

import {
  expectNoServerText,
  handleSession,
  problem,
  renderAt,
  serverMessage,
  signInHeading,
  unauthorized,
} from "./testing/router-harness";

const customerId = "00000000-0000-4000-8000-000000000001";
const cardPath = `/clientes/${customerId}`;
const readAt = "2026-12-10T15:30:00.000Z";
const readAtText = "10/12/2026 12:30";
const refreshedAt = "2026-12-10T16:00:00.000Z";

const action = "Atualizar";
const actionPending = "Atualizando…";
const readText = `Dados do ERP lidos em ${readAtText}`;
const noTimeText = "Horário da leitura do ERP não registrado.";
const staleText = `Não foi possível atualizar agora. Mostrando dados de ${readAtText}`;
const staleNoTimeText = "Não foi possível atualizar agora.";
const leftPortfolioText = "Este cliente não está mais disponível para você";
const genericText = "Não foi possível atualizar o cliente.";
const failedToLoad = "Não foi possível carregar o cliente.";
const noAccess = "Você não tem acesso a esta página";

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
    seller: null,
    erpSellerName: null,
    credit: {
      limitCents: 1_000_000,
      openCents: 300_000,
      overdueCents: 200_000,
      availableCents: 500_000,
    },
    overdueReceivables: [],
    newOrder: { allowed: true, reason: null },
    risk: null,
    erpRefreshedAt: readAt as string | null,
    ...overrides,
  };
}

// The values a refresh brings: different amounts and a later reading time.
const refreshedCard = () =>
  buildCard({
    credit: {
      limitCents: 1_000_000,
      openCents: 100_000,
      overdueCents: 0,
      availableCents: 900_000,
    },
    erpRefreshedAt: refreshedAt,
  });

const before = "R$ 5.000,00";
const after = "R$ 9.000,00";

type RefreshResponse = () => Response | Promise<Response>;

function handleCard(card: Record<string, unknown> = buildCard()) {
  const requests: string[] = [];

  server.use(
    http.get(apiUrl("api/v1/customers/:id"), ({ request }) => {
      requests.push(new URL(request.url).pathname);

      return HttpResponse.json(card);
    }),
  );

  return requests;
}

// Records every refresh request: method, path and body.
function handleRefresh(
  respond: RefreshResponse = () => HttpResponse.json(refreshedCard()),
) {
  const requests: { method: string; path: string; body: string }[] = [];

  server.use(
    http.post(apiUrl("api/v1/customers/:id/refresh"), async ({ request }) => {
      requests.push({
        method: request.method,
        path: new URL(request.url).pathname,
        body: await request.text(),
      });

      return respond();
    }),
  );

  return requests;
}

async function showCard(
  { role = "SELLER", card = buildCard() } = {},
  respond?: RefreshResponse,
) {
  handleCard(card);
  const refreshes = handleRefresh(respond);
  const session = handleSession(role);
  const router = renderAt(cardPath);

  await screen.findByRole("heading", {
    level: 1,
    name: "Construtora Maracatu Ltda",
  });

  return { ...session, router, refreshes };
}

const findAction = () => screen.findByRole("button", { name: action });

async function refresh() {
  const user = userEvent.setup();

  await user.click(await findAction());

  return user;
}

function expectCardKept() {
  expect(
    screen.getByRole("heading", {
      level: 1,
      name: "Construtora Maracatu Ltda",
    }),
  ).toBeInTheDocument();
  expect(screen.getByText(before)).toBeInTheDocument();
  expect(screen.queryByText(after)).not.toBeInTheDocument();
}

async function expectActionAvailable() {
  const button = await findAction();

  expect(button).not.toHaveAttribute("aria-disabled", "true");
}

describe("time of the last ERP reading", () => {
  it("shows when the customer was read, in the browser's time zone", async () => {
    await showCard();

    expect(screen.getByText(readText)).toBeInTheDocument();
  });

  it("says no time is recorded when the field is null, and shows no date", async () => {
    await showCard({ card: buildCard({ erpRefreshedAt: null }) });

    expect(screen.getByText(noTimeText)).toBeInTheDocument();
    expect(screen.queryByText(/Dados do ERP lidos em/)).not.toBeInTheDocument();
  });

  it.each([
    ["missing", undefined],
    ["without an offset", "2026-12-10T15:30:00"],
    ["not a date", "yesterday"],
  ])("fails the card when the field is %s", async (_label, value) => {
    handleCard(buildCard({ erpRefreshedAt: value }));
    handleSession("SELLER");
    renderAt(cardPath);

    expect(await screen.findByText(failedToLoad)).toBeInTheDocument();
    expect(screen.queryByText(/Maracatu/)).not.toBeInTheDocument();
  });
});

describe("refresh the customer", () => {
  it.each(["SELLER", "MANAGER", "FINANCE"])(
    "offers the action to the %s role",
    async (role) => {
      await showCard({ role });

      expect(await findAction()).toBeInTheDocument();
    },
  );

  it("sends a POST with no body to the refresh address of the customer", async () => {
    const { refreshes } = await showCard();

    await refresh();

    await waitFor(() => expect(refreshes).toHaveLength(1));
    expect(refreshes[0]).toEqual({
      method: "POST",
      path: `/api/v1/customers/${customerId}/refresh`,
      body: "",
    });
  });

  it("shows the values and the time of the answer, and the action is available again", async () => {
    await showCard();

    await refresh();

    expect(await screen.findByText(after)).toBeInTheDocument();
    expect(screen.queryByText(before)).not.toBeInTheDocument();
    expect(
      screen.getByText(`Dados do ERP lidos em 10/12/2026 13:00`),
    ).toBeInTheDocument();
    expect(screen.queryByText(readText)).not.toBeInTheDocument();
    await expectActionAvailable();
    expect(screen.queryByText(actionPending)).not.toBeInTheDocument();
  });

  it("does not ask for the card again after a refresh: the answer is the card", async () => {
    handleCard();
    handleRefresh();
    handleSession("SELLER");
    const cardRequests: string[] = [];
    server.use(
      http.get(apiUrl("api/v1/customers/:id"), ({ request }) => {
        cardRequests.push(request.url);

        return HttpResponse.json(buildCard());
      }),
    );
    renderAt(cardPath);
    await screen.findByText(before);
    const opened = cardRequests.length;

    await refresh();
    await screen.findByText(after);

    expect(cardRequests).toHaveLength(opened);
  });

  it("shows a null reading time of the answer as the no-time text", async () => {
    await showCard(undefined, () =>
      HttpResponse.json({ ...refreshedCard(), erpRefreshedAt: null }),
    );

    await refresh();

    expect(await screen.findByText(noTimeText)).toBeInTheDocument();
  });
});

describe("refresh in flight", () => {
  it("reads 'Atualizando…', is marked unavailable, keeps the focus and keeps the values", async () => {
    const held = Promise.withResolvers<void>();
    await showCard(undefined, async () => {
      await held.promise;

      return HttpResponse.json(refreshedCard());
    });

    await refresh();

    const button = await screen.findByRole("button", { name: actionPending });
    expect(button).toHaveAttribute("aria-disabled", "true");
    expect(button).toHaveFocus();
    expectCardKept();

    held.resolve();
    expect(await screen.findByText(after)).toBeInTheDocument();
    expect(await findAction()).toHaveFocus();
  });

  it("sends no second request when activated again before the answer", async () => {
    const held = Promise.withResolvers<void>();
    const { refreshes } = await showCard(undefined, async () => {
      await held.promise;

      return HttpResponse.json(refreshedCard());
    });
    const user = await refresh();
    const button = await screen.findByRole("button", { name: actionPending });

    await user.click(button);
    await user.keyboard("{Enter}");
    await user.click(button);

    expect(refreshes).toHaveLength(1);
    held.resolve();
    await screen.findByText(after);
    expect(refreshes).toHaveLength(1);
  });

  describe("a slow answer", () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    it("stays pending for 2 minutes and shows the answer when it arrives", async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      const held = Promise.withResolvers<void>();
      await showCard(undefined, async () => {
        await held.promise;

        return HttpResponse.json(refreshedCard());
      });
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      await user.click(await findAction());
      await screen.findByRole("button", { name: actionPending });
      await act(async () => {
        await vi.advanceTimersByTimeAsync(120_000);
      });

      expect(
        screen.getByRole("button", { name: actionPending }),
      ).toHaveAttribute("aria-disabled", "true");
      expect(screen.queryByText(genericText)).not.toBeInTheDocument();
      expectCardKept();

      held.resolve();
      expect(await screen.findByText(after)).toBeInTheDocument();
    });
  });
});

describe("refresh failures keep the current card", () => {
  it.each([503, 502])(
    "says the data are from the last reading for %i",
    async (status) => {
      await showCard(undefined, () => problem(status, serverMessage));

      await refresh();

      const message = await screen.findByText(staleText);
      expect(message.closest('[role="status"]')).not.toBeNull();
      expectCardKept();
      await expectActionAvailable();
      expectNoServerText();
    },
  );

  it.each([502, 503])(
    "leaves the date out for %i when it is null",
    async (status) => {
      await showCard({ card: buildCard({ erpRefreshedAt: null }) }, () =>
        problem(status, serverMessage),
      );

      await refresh();

      expect(await screen.findByText(staleNoTimeText)).toBeInTheDocument();
      expect(screen.queryByText(/Mostrando dados de/)).not.toBeInTheDocument();
      expectNoServerText();
    },
  );

  it("tells that the customer left the portfolio on a 404, with no server text", async () => {
    await showCard(undefined, () => problem(404, serverMessage));

    await refresh();

    expect(await screen.findByText(leftPortfolioText)).toBeInTheDocument();
    expectCardKept();
    expectNoServerText();
  });

  it.each([400, 500, 504, 409, 429])(
    "shows the generic message for %i, with no server text",
    async (status) => {
      await showCard(undefined, () => problem(status, serverMessage));

      await refresh();

      expect(await screen.findByText(genericText)).toBeInTheDocument();
      expectCardKept();
      await expectActionAvailable();
      expectNoServerText();
    },
  );

  it("shows the generic message when the server does not answer", async () => {
    await showCard(undefined, () => HttpResponse.error());

    await refresh();

    expect(await screen.findByText(genericText)).toBeInTheDocument();
    expectCardKept();
    await expectActionAvailable();
  });

  it("shows the generic message for an answer outside the contract and draws no partial values", async () => {
    await showCard(undefined, () =>
      HttpResponse.json({ ...refreshedCard(), erpRefreshedAt: undefined }),
    );

    await refresh();

    expect(await screen.findByText(genericText)).toBeInTheDocument();
    expectCardKept();
  });

  it("removes the message when a later refresh succeeds", async () => {
    let answers = 0;
    await showCard(undefined, () =>
      answers++ === 0
        ? problem(503, serverMessage)
        : HttpResponse.json(refreshedCard()),
    );
    const user = await refresh();
    await screen.findByText(staleText);

    await user.click(await findAction());

    expect(await screen.findByText(after)).toBeInTheDocument();
    expect(screen.queryByText(staleText)).not.toBeInTheDocument();
    expect(screen.queryByText(genericText)).not.toBeInTheDocument();
  });

  it("uses the time of the card on screen after a failed refresh, not an older one", async () => {
    let answers = 0;
    await showCard(undefined, () =>
      answers++ === 0
        ? HttpResponse.json(refreshedCard())
        : problem(503, serverMessage),
    );
    const user = await refresh();
    await screen.findByText(after);

    await user.click(await findAction());

    expect(
      await screen.findByText(
        "Não foi possível atualizar agora. Mostrando dados de 10/12/2026 13:00",
      ),
    ).toBeInTheDocument();
  });
});

describe("refresh refused", () => {
  it("shows no customer data after a 403 and checks the session", async () => {
    const { identityRequests } = await showCard(undefined, () =>
      problem(403, serverMessage),
    );
    const checks = identityRequests.length;

    await refresh();

    expect(await screen.findByText(noAccess)).toBeInTheDocument();
    expect(screen.queryByText(/Maracatu/)).not.toBeInTheDocument();
    expect(screen.queryByText(before)).not.toBeInTheDocument();
    expectNoServerText();
    await waitFor(() =>
      expect(identityRequests.length).toBeGreaterThan(checks),
    );
  });

  it("checks the session after a 401 and goes to the sign-in", async () => {
    const { session, router } = await showCard(undefined, () => {
      session.active = false;

      return unauthorized();
    });

    await refresh();

    expect(
      await screen.findByRole("heading", { name: signInHeading }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/entrar");
  });
});
