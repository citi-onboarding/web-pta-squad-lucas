import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";

import {
  allowed,
  creditDraft,
  customerStatuses,
  insufficient,
  malformedDecisions,
} from "@/features/orders/__tests__/credit-fixtures";
import {
  customerId,
  firstDraft,
  portfolio,
  summarize,
} from "@/features/orders/__tests__/fixtures";
import { snapshot } from "@/features/orders/__tests__/send-fixtures";
import { env } from "@/shared/lib/env/env";
import { server } from "@/shared/testing/msw/server";

import {
  buildUser,
  handleIdentity,
  problem,
  renderAt,
} from "./testing/router-harness";

const apiUrl = (path: string) => new URL(path, env.VITE_API_URL).toString();
const draftUrl = apiUrl(`api/v1/orders/${firstDraft.id}`);
const editorPath = `/pedidos/${firstDraft.id}/editar`;
const entryPath = `/pedidos/novo?clienteId=${customerId}`;

const releaseText = /Crédito liberado/;
const excessWords = /^Pedido bloqueado:.*excede/i;
const submitName = /enviar ao erp/i;

// Matches an amount in reais that is labelled as the excess over the limit.
function labelledExcess(amount: string) {
  const label = "(exced|acima|ultrapass)";
  const money = `R\\$\\s*${amount}`;

  return new RegExp(`${label}\\D{0,60}${money}|${money}\\D{0,60}${label}`, "i");
}

type CreditDraft = ReturnType<typeof creditDraft>;

// The server answers each successful save with the next queued response.
function handleDraft(
  initial: Omit<CreditDraft, "sellerId"> & { sellerId: string | null },
) {
  const api = {
    current: initial as object,
    saveResponses: [] as object[],
    replacements: [] as unknown[],
    // Pending saves answer only after this settles.
    saveGate: Promise.resolve(),
    failSave: false,
  };

  server.use(
    http.get(apiUrl("api/v1/sync/status"), () => problem(500)),
    http.get(apiUrl("api/v1/orders"), ({ request }) => {
      const requested = new URL(request.url).searchParams.get("customerId");

      return portfolio.customerIds.includes(requested ?? "")
        ? HttpResponse.json({ orders: [summarize(initial as CreditDraft)] })
        : problem(404);
    }),
    http.get(draftUrl, () => HttpResponse.json(api.current)),
    http.get(`${draftUrl}/send`, () => HttpResponse.json(snapshot())),
    http.put(`${draftUrl}/items`, async ({ request }) => {
      api.replacements.push(await request.json());
      await api.saveGate;

      const next = api.failSave ? undefined : api.saveResponses.shift();

      if (!next) {
        return problem(500);
      }

      api.current = next;

      return HttpResponse.json(next);
    }),
  );

  return api;
}

function findQuantity() {
  return screen.findByRole("spinbutton", { name: /Sample Soap/ });
}

async function saveQuantity(value: string) {
  const user = userEvent.setup();
  const input = await findQuantity();

  await user.clear(input);
  await user.paste(value);
  await user.tab();
}

// The list holding both saved amount terms.
function amounts() {
  return screen.getByText("Total do pedido").closest("dl") as HTMLElement;
}

// Smallest region holding both the decision and the amount comparison. It must
// not stretch over the item list, so that the reason stays beside the amounts.
function creditArea(decision: HTMLElement) {
  let area: HTMLElement = decision;

  while (!area.contains(amounts()) && area.parentElement) {
    area = area.parentElement;
  }

  expect(area).not.toContainElement(
    screen.getByRole("heading", { name: "Itens do pedido" }),
  );

  return area;
}

function expectAnnounced(decision: HTMLElement) {
  expect(
    decision.closest('[role="status"], [role="alert"], [aria-live]'),
    "decision inside a live region",
  ).not.toBeNull();
}

function expectNoSubmitAction() {
  expect(screen.getByRole("button", { name: submitName })).toHaveAttribute(
    "aria-disabled",
    "true",
  );
  expect(
    screen.queryByRole("link", { name: submitName }),
  ).not.toBeInTheDocument();
}

function expectSubmitAction() {
  expect(screen.getByRole("button", { name: submitName })).not.toHaveAttribute(
    "aria-disabled",
    "true",
  );
}

async function findRelease() {
  const decision = await screen.findByText(releaseText);
  expectAnnounced(decision);

  return creditArea(decision);
}

async function findExcess(amount: string) {
  return waitFor(() => {
    const decision = screen.getByText(excessWords);
    expectAnnounced(decision);
    const area = creditArea(decision);

    expect(area).toHaveTextContent(labelledExcess(amount));
    expect(screen.queryByText(releaseText)).not.toBeInTheDocument();

    return area;
  });
}

function expectAmounts(total: RegExp, credit: RegExp) {
  const totalTerm = screen.getByText("Total do pedido").nextElementSibling;
  const creditTerm = screen.getByText(
    "Crédito disponível atual",
  ).nextElementSibling;

  expect(totalTerm).toHaveTextContent(total);
  expect(creditTerm).toHaveTextContent(credit);
}

beforeEach(() => {
  handleIdentity(() => HttpResponse.json(buildUser("SELLER")));
});

describe("credit release", () => {
  it.each([
    { name: "below the limit", credit: 2000, creditText: /R\$\s*20,00/ },
    { name: "equal to the limit", credit: 1500, creditText: /R\$\s*15,00/ },
  ])(
    "shows the release for a total $name with the send action",
    async ({ credit, creditText }) => {
      handleDraft(creditDraft(3, credit, allowed));
      renderAt(editorPath);

      await findRelease();

      expectAmounts(/R\$\s*15,00/, creditText);
      expect(screen.queryByText(excessWords)).not.toBeInTheDocument();
      expectSubmitAction();
    },
  );
});

describe("customer status block", () => {
  const cases = customerStatuses.flatMap((status) => [
    { ...status, name: "within the limit", credit: 2000 },
    { ...status, name: "above the limit", credit: 1200 },
  ]);

  it.each(cases)(
    "explains the $customerStatus status as the reason for a total $name",
    async ({ customerStatus, reason, credit }) => {
      handleDraft(
        creditDraft(3, credit, {
          kind: "customer-not-active",
          customerStatus,
        }),
      );
      renderAt(editorPath);

      const decision = await screen.findByText(reason);

      expectAnnounced(decision);
      creditArea(decision);
      expect(decision).not.toHaveTextContent(customerStatus);
      expect(screen.queryByText(releaseText)).not.toBeInTheDocument();
      // Status takes precedence, so the amount is not offered as a reason.
      expect(screen.queryByText(excessWords)).not.toBeInTheDocument();
      expectNoSubmitAction();
    },
  );

  it("keeps a blocked draft saveable", async () => {
    const decision = {
      kind: "customer-not-active",
      customerStatus: "BLOCKED",
    } as const;
    const api = handleDraft(creditDraft(3, 2000, decision));
    api.saveResponses = [creditDraft(4, 2000, decision)];
    renderAt(editorPath);

    await saveQuantity("4");

    await waitFor(() => expect(amounts()).toHaveTextContent(/R\$\s*20,00/));
    expect(await screen.findByText("Alterações salvas")).toBeInTheDocument();
    expect(api.replacements).toEqual([
      { items: [{ productId: firstDraft.items[0]?.productId, quantity: 4 }] },
    ]);
    expect(screen.getByText(customerStatuses[0].reason)).toBeInTheDocument();
  });
});

describe("amount block", () => {
  it("shows the saved total, available credit and excess in reais", async () => {
    handleDraft(creditDraft(3, 1200, insufficient(300)));
    renderAt(editorPath);

    const area = await findExcess("3,00");

    expect(area).toHaveTextContent(/R\$\s*15,00/);
    expect(area).toHaveTextContent(/R\$\s*12,00/);
    expectNoSubmitAction();
  });

  it("blocks and then releases the draft through two successful saves", async () => {
    const api = handleDraft(creditDraft(3, 2000, allowed));
    api.saveResponses = [
      creditDraft(5, 2000, insufficient(500)),
      creditDraft(4, 2000, allowed),
    ];
    renderAt(editorPath);

    await findRelease();
    await saveQuantity("5");

    await findExcess("5,00");
    expectAmounts(/R\$\s*25,00/, /R\$\s*20,00/);
    expect(await screen.findByText("Alterações salvas")).toBeInTheDocument();

    await saveQuantity("4");

    await findRelease();
    expectAmounts(/R\$\s*20,00/, /R\$\s*20,00/);
    expect(screen.queryByText(excessWords)).not.toBeInTheDocument();
    expect(await screen.findByText("Alterações salvas")).toBeInTheDocument();
    expect(api.replacements).toHaveLength(2);
    expect(
      screen.queryByRole("button", { name: "Tentar novamente" }),
    ).toBeNull();
  });
});

describe("decision of the last saved draft", () => {
  it("shows the latest server decision when the URL is opened again", async () => {
    const api = handleDraft(creditDraft(3, 2000, allowed));
    api.saveResponses = [creditDraft(4, 2000, allowed)];
    renderAt(editorPath);
    await saveQuantity("4");
    await waitFor(() => expect(amounts()).toHaveTextContent(/R\$\s*20,00/));

    cleanup();
    // Synchronized credit changed while the page was closed.
    api.current = creditDraft(4, 1200, insufficient(800));
    renderAt(editorPath);

    await findExcess("8,00");
    expectAmounts(/R\$\s*20,00/, /R\$\s*12,00/);
    expect(await findQuantity()).toHaveValue(4);
  });

  it("refreshes the cached decision when the seller returns to the draft", async () => {
    const api = handleDraft(creditDraft(3, 2000, allowed));
    const router = renderAt(editorPath);
    await findRelease();

    await router.navigate(entryPath);
    await waitFor(() =>
      expect(screen.queryByRole("spinbutton")).not.toBeInTheDocument(),
    );
    api.current = creditDraft(3, 1200, insufficient(300));
    await router.navigate(editorPath);

    await findExcess("3,00");
    expectAmounts(/R\$\s*15,00/, /R\$\s*12,00/);
  });

  it("keeps the saved comparison while a save is pending or failed", async () => {
    const api = handleDraft(creditDraft(3, 1200, insufficient(300)));
    api.saveResponses = [creditDraft(2, 1200, allowed)];
    let release = () => {};
    api.saveGate = new Promise((resolve) => {
      release = resolve;
    });
    api.failSave = true;
    renderAt(editorPath);

    await saveQuantity("2");
    await waitFor(() => expect(api.replacements).toHaveLength(1));

    await findExcess("3,00");
    expectAmounts(/R\$\s*15,00/, /R\$\s*12,00/);

    release();

    const failureMessage = await screen.findByText(
      "Não foi possível salvar as alterações.",
    );
    expect(failureMessage.closest('[role="alert"]')).not.toBeNull();
    await findExcess("3,00");
    expectAmounts(/R\$\s*15,00/, /R\$\s*12,00/);
    expect(await findQuantity()).toHaveValue(2);

    api.failSave = false;
    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Tentar novamente" }));

    await findRelease();
    expectAmounts(/R\$\s*10,00/, /R\$\s*12,00/);
  });
});

describe("missing or malformed credit decision", () => {
  it.each(malformedDecisions)(
    "treats a draft read with $name as a failed load",
    async ({ creditDecision }) => {
      const api = handleDraft(creditDraft(3, 2000, allowed));
      api.current = { ...creditDraft(3, 2000, allowed), creditDecision };
      renderAt(editorPath);

      await waitFor(() =>
        expect(screen.getByRole("alert")).toHaveTextContent(
          "Não foi possível carregar o rascunho.",
        ),
      );
      expect(screen.queryByText(releaseText)).not.toBeInTheDocument();
      expect(screen.queryByText(excessWords)).not.toBeInTheDocument();
      expect(screen.queryByRole("spinbutton")).not.toBeInTheDocument();
    },
  );

  it.each(malformedDecisions)(
    "treats an item save answered with $name as a failed save",
    async ({ creditDecision }) => {
      const api = handleDraft(creditDraft(3, 2000, allowed));
      api.saveResponses = [
        { ...creditDraft(5, 2000, allowed), creditDecision },
        creditDraft(5, 2000, insufficient(500)),
      ];
      renderAt(editorPath);

      await saveQuantity("5");

      await waitFor(() =>
        expect(screen.getByRole("alert")).toHaveTextContent(
          "Não foi possível salvar as alterações.",
        ),
      );
      // The previous decision and amounts stay; the edit stays pending.
      await findRelease();
      expectAmounts(/R\$\s*15,00/, /R\$\s*20,00/);
      expect(screen.queryByText(excessWords)).not.toBeInTheDocument();
      expect(await findQuantity()).toHaveValue(5);

      await userEvent
        .setup()
        .click(screen.getByRole("button", { name: "Tentar novamente" }));

      await findExcess("5,00");
      expectAmounts(/R\$\s*25,00/, /R\$\s*20,00/);
    },
  );
});

describe("manager credit decision", () => {
  beforeEach(() => {
    handleIdentity(() => HttpResponse.json(buildUser("MANAGER")));
  });

  it("follows the saved decision of an unassigned draft", async () => {
    const unassigned = (
      quantity: number,
      decision: Parameters<typeof creditDraft>[2],
    ) => ({ ...creditDraft(quantity, 2000, decision), sellerId: null });
    const api = handleDraft(unassigned(3, allowed));
    api.saveResponses = [
      unassigned(5, insufficient(500)),
      unassigned(4, allowed),
    ];
    renderAt(editorPath);

    await findRelease();
    expectSubmitAction();
    await saveQuantity("5");

    await findExcess("5,00");
    expectAmounts(/R\$\s*25,00/, /R\$\s*20,00/);

    await saveQuantity("4");

    await findRelease();
    expectAmounts(/R\$\s*20,00/, /R\$\s*20,00/);
    expect(api.replacements).toHaveLength(2);
  });

  it("explains the status block of a seller's draft and keeps it saveable", async () => {
    const decision = {
      kind: "customer-not-active",
      customerStatus: "BLOCKED",
    } as const;
    const api = handleDraft(creditDraft(3, 1200, decision));
    api.saveResponses = [creditDraft(4, 1200, decision)];
    renderAt(editorPath);

    const reason = await screen.findByText(customerStatuses[0].reason);
    expectAnnounced(reason);
    expect(screen.queryByText(excessWords)).not.toBeInTheDocument();

    await saveQuantity("4");

    await waitFor(() => expect(amounts()).toHaveTextContent(/R\$\s*20,00/));
    expect(await screen.findByText("Alterações salvas")).toBeInTheDocument();
    expect(api.replacements).toHaveLength(1);
    expect(screen.getByText(customerStatuses[0].reason)).toBeInTheDocument();
    expect(screen.queryByText(excessWords)).not.toBeInTheDocument();
    expectNoSubmitAction();
  });
});

// The customer card carries the limit and what is committed; the draft does not.
function handleCard(
  credit: {
    limitCents: number;
    openCents: number;
    overdueCents: number;
    availableCents: number;
  } | null,
) {
  server.use(
    http.get(apiUrl("api/v1/customers/:id"), () =>
      credit
        ? HttpResponse.json({
            id: customerId,
            erpId: "C0101",
            name: "Construções Sobral",
            cnpj: "61636375000137",
            city: "Recife",
            state: "PE",
            segment: "Construção",
            status: "ACTIVE",
            seller: null,
            erpSellerName: null,
            credit,
            overdueReceivables: [],
            erpRefreshedAt: "2026-12-10T15:30:00.000Z",
            newOrder: { allowed: true, reason: null },
            risk: null,
          })
        : problem(404),
    ),
  );
}

const remainingCredit = () =>
  screen.getByText("Crédito restante após o pedido").nextElementSibling;
const creditLimit = () =>
  screen.getByText("Limite de crédito").nextElementSibling;
const projectedBar = (name: string | RegExp) =>
  screen.findByRole("img", { name }, { timeout: 3000 });

describe("projected credit of the order being built", () => {
  it("projects an order within the limit", async () => {
    handleCard({
      limitCents: 1_000_000,
      openCents: 300_000,
      overdueCents: 100_000,
      availableCents: 600_000,
    });
    // 400 soaps at R$ 5,00: an order of R$ 2.000,00.
    handleDraft(creditDraft(400, 600_000, allowed));
    renderAt(editorPath);

    const bar = await projectedBar(
      "Comprometimento projetado de 60% do limite.",
    );

    await waitFor(() =>
      expect(creditLimit()).toHaveTextContent(/R\$\s*10\.000,00/),
    );
    expect(remainingCredit()).toHaveTextContent(/R\$\s*4\.000,00/);
    expect(
      screen.getByText(
        "Projeção deste pedido: não reserva crédito nem atualiza o ERP.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("Em aberto")).toBeInTheDocument();
    expect(screen.getByText("Vencido")).toBeInTheDocument();
    expect(screen.getByText("Este pedido")).toBeInTheDocument();
    expect(screen.getByText("Restante")).toBeInTheDocument();
    const widths = Array.from(bar.children).map((part) =>
      Number.parseFloat((part as HTMLElement).style.width),
    );
    expect(widths).toEqual([30, 10, 20]);
  });

  it("shows a negative remainder and keeps the bar inside its track over the available credit", async () => {
    handleCard({
      limitCents: 1_000_000,
      openCents: 300_000,
      overdueCents: 100_000,
      availableCents: 100_000,
    });
    // 1.400 soaps at R$ 5,00: an order of R$ 7.000,00 against R$ 1.000,00.
    handleDraft(creditDraft(1400, 100_000, insufficient(600_000)));
    renderAt(editorPath);

    const bar = await projectedBar(
      "Comprometimento projetado de 110% do limite.",
    );

    expect(remainingCredit()).toHaveTextContent(/-R\$\s*6\.000,00/);
    const widths = Array.from(bar.children).map((part) =>
      Number.parseFloat((part as HTMLElement).style.width),
    );
    expect(widths.reduce((sum, width) => sum + width, 0)).toBeLessThanOrEqual(
      100.000001,
    );
    // The decision shown is the one the server saved.
    expect(screen.getByText("Crédito insuficiente")).toBeInTheDocument();
    expect(screen.getByText(excessWords)).toBeInTheDocument();
  });

  it("measures the order against the available credit when the limit cannot be read", async () => {
    handleCard(null);
    handleDraft(creditDraft(400, 500_000, allowed));
    renderAt(editorPath);

    await projectedBar(/^Comprometimento projetado de 40%/);

    expect(creditLimit()).toHaveTextContent("indisponível agora");
    expect(screen.getByText("40% do disponível")).toBeInTheDocument();
    expect(remainingCredit()).toHaveTextContent(/R\$\s*3\.000,00/);
    expect(screen.getByText("Este pedido")).toBeInTheDocument();
    expect(screen.getByText("Restante")).toBeInTheDocument();
    expect(screen.queryByText("Em aberto")).not.toBeInTheDocument();
    expect(screen.queryByText("Vencido")).not.toBeInTheDocument();
  });

  it("has nothing to measure without a limit or available credit", async () => {
    handleCard(null);
    handleDraft(creditDraft(3, 0, insufficient(1500)));
    renderAt(editorPath);

    await projectedBar("Sem limite para medir o comprometimento.");

    expect(creditLimit()).toHaveTextContent("indisponível agora");
    expect(screen.getByText("—")).toBeInTheDocument();
  });

  it("shows neither the bar nor the remaining credit for a customer status block", async () => {
    handleCard({
      limitCents: 1_000_000,
      openCents: 300_000,
      overdueCents: 100_000,
      availableCents: 600_000,
    });
    handleDraft(
      creditDraft(400, 600_000, {
        kind: "customer-not-active",
        customerStatus: "BLOCKED",
      }),
    );
    renderAt(editorPath);

    await screen.findByText(customerStatuses[0].reason);
    await waitFor(() =>
      expect(creditLimit()).toHaveTextContent(/R\$\s*10\.000,00/),
    );

    expect(
      screen.queryByRole("img", { name: /Comprometimento|Sem limite/ }),
    ).toBeNull();
    expect(screen.queryByText("Comprometimento projetado")).toBeNull();
    expect(screen.queryByText("Crédito restante após o pedido")).toBeNull();
  });
});
