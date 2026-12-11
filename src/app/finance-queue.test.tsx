import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import {
  approvalResult,
  approvedOrder,
  waitingOrders,
} from "@/features/finance-queue/__tests__/fixtures";
import { sentDetail } from "@/features/orders/__tests__/tracked-order-fixtures";
import type { TrackedDetail } from "@/features/orders/__tests__/tracked-order-fixtures";
import { formatCents } from "@/shared/lib/format-cents";
import { server } from "@/shared/testing/msw/server";
import { apiUrl } from "@/shared/testing/test-api-client";

import {
  handleSession,
  problem,
  renderAt,
  signInHeading,
} from "./testing/router-harness";

const path = "/financeiro/fila";
const queueUrl = apiUrl("api/v1/orders/finance-queue");
const [first, second] = waitingOrders as [
  (typeof waitingOrders)[number],
  (typeof waitingOrders)[number],
];

// The queue answers the current list; each decision removes the order.
function handleQueue(
  options: {
    orders?: unknown[];
    approve?: () => Response | Promise<Response>;
    reject?: () => Response | undefined | Promise<Response>;
  } = {},
) {
  handleSession("FINANCE");
  const api = {
    orders: [...(options.orders ?? waitingOrders)] as { id: string }[],
    reads: 0,
    approvals: [] as string[],
    rejections: [] as { id: string; body: unknown }[],
  };
  server.use(
    http.get(apiUrl("api/v1/sync/status"), () => problem(500)),
    http.get(queueUrl, () => {
      api.reads += 1;
      return HttpResponse.json({ orders: api.orders });
    }),
    http.post(apiUrl("api/v1/orders/:id/approve"), async ({ params }) => {
      const id = String(params.id);
      api.approvals.push(id);
      const answer = await options.approve?.();
      if (answer) return answer;
      api.orders = api.orders.filter((order) => order.id !== id);
      return HttpResponse.json(approvalResult("SENT_TO_ERP", 70001));
    }),
    http.post(
      apiUrl("api/v1/orders/:id/reject"),
      async ({ params, request }) => {
        const id = String(params.id);
        api.rejections.push({ id, body: await request.json() });
        const answer = await options.reject?.();
        if (answer) return answer;
        api.orders = api.orders.filter((order) => order.id !== id);
        return HttpResponse.json({
          orderId: id,
          status: "REJECTED",
          rejectionReason: "Cliente com títulos vencidos",
        });
      },
    ),
  );
  return api;
}

const findRow = (name: string) =>
  screen.findByRole("article", { name: new RegExp(name) });

// The dialogs only repeat what confirms the decision.
function expectDecisionSummary(dialog: HTMLElement) {
  const summary = within(dialog);
  const valueOf = (term: string) =>
    summary.getByText(term).nextElementSibling?.textContent;

  expect(summary.getByText(first.customer.name)).toBeVisible();
  expect(summary.getByText(/C0102.*Ana Souza/)).toBeVisible();
  expect(valueOf("Valor total do pedido")).toBe(formatCents(first.totalCents));
  expect(valueOf("Excedente de crédito")).toBe(formatCents(first.excessCents!));
  expect(summary.queryByText("Cliente paga na sexta")).not.toBeInTheDocument();
  expect(
    summary.queryByText(formatCents(first.availableCreditCents!)),
  ).not.toBeInTheDocument();
}

describe("finance queue page", () => {
  it("lists the waiting orders with the amounts and the justification", async () => {
    handleQueue();
    renderAt(path);

    expect(
      await screen.findByRole("heading", { name: "Fila do financeiro" }),
    ).toBeVisible();
    const detail = await findRow(first.customer.name);
    const queued = within(
      screen.getByRole("list", { name: "Pedidos aguardando" }),
    ).getAllByRole("button");
    expect(queued).toHaveLength(2);
    expect(queued[0]).toHaveTextContent(first.customer.name);
    expect(queued[0]).toHaveTextContent(first.customer.erpId);
    expect(queued[0]).toHaveTextContent("Ana Souza");
    expect(queued[0]).toHaveTextContent(/Total\s*R\$\s*20\.000,00/);
    expect(queued[0]).toHaveTextContent(/Excedente\s*R\$\s*5\.000,00/);
    expect(queued[0]).toHaveTextContent(/09\/12\/2026 às 10:00/);
    expect(queued[0]).toHaveAttribute("aria-current", "true");
    expect(queued[1]).toHaveTextContent("Sem vendedor");
    expect(queued[1]).not.toHaveAttribute("aria-current");

    expect(screen.getAllByRole("article")).toEqual([detail]);
    expect(detail).toHaveTextContent(/Limite disponível\s*R\$\s*15\.000,00/);
    expect(detail).toHaveTextContent("Cliente paga na sexta");
    expect(
      within(detail).getByRole("img", {
        name: /Dentro do limite R\$\s*15\.000,00.*excedente R\$\s*5\.000,00/i,
      }),
    ).toBeVisible();
  });

  it("shows the order clicked in the queue", async () => {
    handleQueue();
    renderAt(path);
    const user = userEvent.setup();
    await findRow(first.customer.name);

    const item = screen.getByRole("button", {
      name: new RegExp(second.customer.name),
    });
    await user.click(item);

    expect(item).toHaveAttribute("aria-current", "true");
    const detail = await findRow(second.customer.name);
    expect(detail).toHaveTextContent("Bruno Lima");
    expect(detail).toHaveTextContent(second.justification);
  });

  it("says that nothing waits", async () => {
    handleSession("FINANCE");
    server.use(
      http.get(apiUrl("api/v1/sync/status"), () => problem(500)),
      http.get(queueUrl, () => HttpResponse.json({ orders: [] })),
    );
    renderAt(path);

    expect(
      await screen.findByText("Nenhum pedido aguardando o financeiro"),
    ).toBeVisible();
  });

  it("offers a retry when the queue cannot be read", async () => {
    handleSession("FINANCE");
    let reads = 0;
    server.use(
      http.get(apiUrl("api/v1/sync/status"), () => problem(500)),
      http.get(queueUrl, () => {
        reads += 1;
        return reads === 1
          ? problem(500)
          : HttpResponse.json({ orders: waitingOrders });
      }),
    );
    renderAt(path);

    await userEvent
      .setup()
      .click(await screen.findByRole("button", { name: "Tentar novamente" }));

    expect(await findRow(first.customer.name)).toBeVisible();
  });

  it("approves after confirmation, shows the ERP number and refreshes", async () => {
    const api = handleQueue();
    renderAt(path);
    const user = userEvent.setup();

    const row = await findRow(first.customer.name);
    await user.click(within(row).getByRole("button", { name: "Aprovar" }));
    const dialog = await screen.findByRole("dialog", {
      name: "Aprovar pedido",
    });
    expect(api.approvals).toEqual([]);
    await user.click(
      within(dialog).getByRole("button", { name: "Aprovar e enviar ao ERP" }),
    );

    expect(
      await screen.findByText("Pedido registrado com sucesso"),
    ).toBeVisible();
    expect(screen.getByText("70001")).toBeVisible();
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
    expect(api.approvals).toEqual([first.id]);

    await user.click(screen.getByRole("button", { name: "Voltar à fila" }));
    expect(await findRow(second.customer.name)).toBeVisible();
    await waitFor(() =>
      expect(
        screen.queryByRole("article", {
          name: new RegExp(first.customer.name),
        }),
      ).not.toBeInTheDocument(),
    );
  });

  it("says when the approved order did not reach the ERP", async () => {
    handleQueue({
      approve: () => HttpResponse.json(approvalResult("SEND_ERROR", null)),
    });
    renderAt(path);
    const user = userEvent.setup();

    const row = await findRow(first.customer.name);
    await user.click(within(row).getByRole("button", { name: "Aprovar" }));
    await user.click(
      await screen.findByRole("button", { name: "Aprovar e enviar ao ERP" }),
    );

    expect(
      await screen.findByText("Resultado ainda não confirmado"),
    ).toBeVisible();
    expect(
      screen.getByText(/aprovado, mas o ERP ainda não recebeu/i),
    ).toBeVisible();
  });

  it("shows the ERP send screen while the approval is open", async () => {
    let answer: (response: Response) => void = () => undefined;
    handleQueue({
      approve: () =>
        new Promise<Response>((resolve) => {
          answer = resolve;
        }),
    });
    renderAt(path);
    const user = userEvent.setup();

    const row = await findRow(first.customer.name);
    await user.click(within(row).getByRole("button", { name: "Aprovar" }));
    await user.click(
      await screen.findByRole("button", { name: "Aprovar e enviar ao ERP" }),
    );

    expect(await screen.findByText("Enviando ao ERP")).toBeVisible();
    expect(screen.getByRole("heading", { name: "Envio ao ERP" })).toBeVisible();
    answer(HttpResponse.json(approvalResult("SENT_TO_ERP", 70001)));
    expect(
      await screen.findByText("Pedido registrado com sucesso"),
    ).toBeVisible();
  });

  it("shows what is decided in the approval and rejection dialogs", async () => {
    handleQueue();
    renderAt(path);
    const user = userEvent.setup();

    const row = await findRow(first.customer.name);
    await user.click(within(row).getByRole("button", { name: "Aprovar" }));
    const approval = await screen.findByRole("dialog", {
      name: "Aprovar pedido",
    });
    expectDecisionSummary(approval);
    await user.click(
      within(approval).getByRole("button", { name: "Cancelar" }),
    );
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );

    await user.click(within(row).getByRole("button", { name: "Recusar" }));
    expectDecisionSummary(
      await screen.findByRole("dialog", { name: "Recusar pedido" }),
    );
  });

  it("says that an order was already decided and refreshes the list", async () => {
    const api = handleQueue({
      approve: () =>
        HttpResponse.json(
          {
            type: "urn:distrilux:problem:order-not-awaiting-finance",
            title: "Conflict",
            status: 409,
          },
          {
            status: 409,
            headers: { "Content-Type": "application/problem+json" },
          },
        ),
    });
    renderAt(path);
    const user = userEvent.setup();

    const row = await findRow(first.customer.name);
    const readsBefore = api.reads;
    await user.click(within(row).getByRole("button", { name: "Aprovar" }));
    await user.click(
      await screen.findByRole("button", { name: "Aprovar e enviar ao ERP" }),
    );

    expect(await screen.findByText(/já foi decidido/i)).toBeVisible();
    await waitFor(() => expect(api.reads).toBeGreaterThan(readsBefore));
  });

  it("rejects with the trimmed reason and refreshes", async () => {
    const api = handleQueue();
    renderAt(path);
    const user = userEvent.setup();

    const row = await findRow(first.customer.name);
    await user.click(within(row).getByRole("button", { name: "Recusar" }));
    const dialog = await screen.findByRole("dialog", {
      name: "Recusar pedido",
    });
    const confirm = within(dialog).getByRole("button", {
      name: "Recusar pedido",
    });
    expect(confirm).toBeDisabled();
    await user.type(within(dialog).getByLabelText(/motivo/i), "   ");
    expect(confirm).toBeDisabled();
    await user.type(
      within(dialog).getByLabelText(/motivo/i),
      "Cliente com títulos vencidos ",
    );
    await user.click(confirm);

    expect(await screen.findByText(/pedido recusado/i)).toBeVisible();
    // The next waiting order takes the detail.
    expect(await findRow(second.customer.name)).toBeVisible();
    expect(api.rejections).toEqual([
      { id: first.id, body: { reason: "Cliente com títulos vencidos" } },
    ]);
    await waitFor(() =>
      expect(
        screen.queryByRole("article", {
          name: new RegExp(first.customer.name),
        }),
      ).not.toBeInTheDocument(),
    );
  });

  it("sends the rejection once on a repeated confirmation", async () => {
    const api = handleQueue();
    renderAt(path);
    const user = userEvent.setup();

    const row = await findRow(first.customer.name);
    await user.click(within(row).getByRole("button", { name: "Recusar" }));
    const dialog = await screen.findByRole("dialog", {
      name: "Recusar pedido",
    });
    await user.type(within(dialog).getByLabelText(/motivo/i), "Sem limite");
    const confirm = within(dialog).getByRole("button", {
      name: "Recusar pedido",
    });
    fireEvent.click(confirm);
    fireEvent.click(confirm);

    expect(await screen.findByText(/pedido recusado/i)).toBeVisible();
    expect(api.rejections).toHaveLength(1);
  });
});

const notAwaitingFinance = () =>
  HttpResponse.json(
    {
      type: "urn:distrilux:problem:order-not-awaiting-finance",
      title: "Conflict",
      status: 409,
    },
    {
      status: 409,
      headers: { "Content-Type": "application/problem+json" },
    },
  );

// jsdom has no native Escape handling for dialogs: the dialog `cancel` event
// stands for the key.
function pressEscape(dialog: HTMLElement) {
  fireEvent(dialog, new Event("cancel", { cancelable: true }));
}

// Longer than the dialog's exit, so a wrongly started close has finished.
const pastExit = () => new Promise((resolve) => setTimeout(resolve, 250));

describe("finance queue PR review fixes", () => {
  it("keeps the rejection dialog open while the request is open", async () => {
    let answer: (response: Response) => void = () => undefined;
    const api = handleQueue({
      reject: () =>
        new Promise<Response>((resolve) => {
          answer = resolve;
        }),
    });
    renderAt(path);
    const user = userEvent.setup();

    const row = await findRow(first.customer.name);
    await user.click(within(row).getByRole("button", { name: "Recusar" }));
    const dialog = await screen.findByRole("dialog", {
      name: "Recusar pedido",
    });
    await user.type(within(dialog).getByLabelText(/motivo/i), "Sem limite");
    await user.click(
      within(dialog).getByRole("button", { name: "Recusar pedido" }),
    );
    await waitFor(() => expect(api.rejections).toHaveLength(1));

    expect(
      within(dialog).getByRole("button", { name: "Cancelar" }),
    ).toBeDisabled();
    pressEscape(dialog);
    await pastExit();
    expect(
      screen.getByRole("dialog", { name: "Recusar pedido" }),
    ).toBeVisible();
    expect(dialog).not.toHaveAttribute("data-closing");

    answer(
      HttpResponse.json({
        orderId: first.id,
        status: "REJECTED",
        rejectionReason: "Sem limite",
      }),
    );
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
  });

  it("names the seller who will read the rejection reason", async () => {
    handleQueue();
    renderAt(path);
    const user = userEvent.setup();

    const row = await findRow(first.customer.name);
    await user.click(within(row).getByRole("button", { name: "Recusar" }));
    const dialog = await screen.findByRole("dialog", {
      name: "Recusar pedido",
    });
    await user.type(
      within(dialog).getByLabelText(/motivo/i),
      "Cliente com títulos vencidos",
    );
    await user.click(
      within(dialog).getByRole("button", { name: "Recusar pedido" }),
    );

    expect(
      await screen.findByText(
        "Pedido recusado. Ana Souza verá o motivo em Meus pedidos.",
      ),
    ).toBeVisible();
    expect(screen.queryByText(/Mercado Sol verá/)).not.toBeInTheDocument();
  });

  it("says the seller will read the reason when the order has no seller", async () => {
    handleQueue();
    renderAt(path);
    const user = userEvent.setup();
    await findRow(first.customer.name);
    await user.click(
      screen.getByRole("button", { name: new RegExp(second.customer.name) }),
    );

    const row = await findRow(second.customer.name);
    await user.click(within(row).getByRole("button", { name: "Recusar" }));
    const dialog = await screen.findByRole("dialog", {
      name: "Recusar pedido",
    });
    await user.type(within(dialog).getByLabelText(/motivo/i), "Sem limite");
    await user.click(
      within(dialog).getByRole("button", { name: "Recusar pedido" }),
    );

    expect(
      await screen.findByText(
        "Pedido recusado. O vendedor verá o motivo em Meus pedidos.",
      ),
    ).toBeVisible();
  });

  it("says that a rejected order was already decided and refreshes the list", async () => {
    const api = handleQueue({ reject: notAwaitingFinance });
    renderAt(path);
    const user = userEvent.setup();

    const row = await findRow(first.customer.name);
    const readsBefore = api.reads;
    await user.click(within(row).getByRole("button", { name: "Recusar" }));
    const dialog = await screen.findByRole("dialog", {
      name: "Recusar pedido",
    });
    await user.type(within(dialog).getByLabelText(/motivo/i), "Sem limite");
    await user.click(
      within(dialog).getByRole("button", { name: "Recusar pedido" }),
    );

    expect(await screen.findByText(/já foi decidido/i)).toBeVisible();
    await waitFor(() => expect(api.reads).toBeGreaterThan(readsBefore));
  });

  it("says the order went back to the seller when the ERP refuses the approval", async () => {
    handleQueue({
      approve: () => HttpResponse.json(approvalResult("DRAFT", null)),
    });
    renderAt(path);
    const user = userEvent.setup();

    const row = await findRow(first.customer.name);
    await user.click(within(row).getByRole("button", { name: "Aprovar" }));
    await user.click(
      await screen.findByRole("button", { name: "Aprovar e enviar ao ERP" }),
    );

    expect(await screen.findByText("Envio recusado pelo ERP")).toBeVisible();
    expect(screen.getByText(/voltou ao vendedor como rascunho/i)).toBeVisible();
  });

  it("sends the approval once when it is confirmed twice before the answer", async () => {
    let answer: (response: Response) => void = () => undefined;
    const api = handleQueue({
      approve: () =>
        new Promise<Response>((resolve) => {
          answer = resolve;
        }),
    });
    renderAt(path);
    const user = userEvent.setup();

    const row = await findRow(first.customer.name);
    await user.click(within(row).getByRole("button", { name: "Aprovar" }));
    const confirm = await screen.findByRole("button", {
      name: "Aprovar e enviar ao ERP",
    });
    fireEvent.click(confirm);
    fireEvent.click(confirm);

    expect(await screen.findByText("Enviando ao ERP")).toBeVisible();
    answer(HttpResponse.json(approvalResult("SENT_TO_ERP", 70001)));
    expect(
      await screen.findByText("Pedido registrado com sucesso"),
    ).toBeVisible();
    expect(api.approvals).toEqual([first.id]);
  });

  it("follows the session handling when the queue answers 401", async () => {
    const { session, identityRequests } = handleSession("FINANCE");
    server.use(
      http.get(apiUrl("api/v1/sync/status"), () => problem(500)),
      http.get(queueUrl, () => {
        session.active = false;
        return problem(401);
      }),
    );
    renderAt(path);

    expect(
      await screen.findByRole("heading", { name: signInHeading }),
    ).toBeVisible();
    expect(identityRequests.length).toBeGreaterThanOrEqual(2);
  });

  it.each([
    ["a date without offset", "2026-12-09T10:00:00"],
    ["a date that is not ISO", "09/12/2026 10:00"],
    ["text", "ontem"],
  ])(
    "treats %s as forwardedAt as an invalid answer of the queue",
    async (_name, forwardedAt) => {
      handleSession("FINANCE");
      server.use(
        http.get(apiUrl("api/v1/sync/status"), () => problem(500)),
        http.get(queueUrl, () =>
          HttpResponse.json({ orders: [{ ...first, forwardedAt }] }),
        ),
      );
      renderAt(path);

      expect(
        await screen.findByText(
          "Não foi possível carregar a fila do financeiro.",
        ),
      ).toBeVisible();
      expect(
        screen.getByRole("button", { name: "Tentar novamente" }),
      ).toBeVisible();
      expect(screen.queryByRole("article")).not.toBeInTheDocument();
    },
  );
});

const decidedConflict = () =>
  HttpResponse.json(
    {
      type: "urn:distrilux:problem:order-not-awaiting-finance",
      title: "Conflict",
      status: 409,
    },
    { status: 409, headers: { "Content-Type": "application/problem+json" } },
  );

// S3-07 D7: only finance resends an approved order.
describe("finance queue approved orders", () => {
  it("reads an entry without a status as waiting for a decision", async () => {
    // The shared fixtures carry neither `status` nor `nextAction`.
    handleQueue();
    renderAt(path);

    const row = await findRow(first.customer.name);

    expect(within(row).getByRole("button", { name: "Aprovar" })).toBeVisible();
    expect(within(row).getByRole("button", { name: "Recusar" })).toBeVisible();
    expect(
      within(row).queryByRole("button", { name: "Tentar de novo" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Erro de envio")).not.toBeInTheDocument();
  });

  it.each(["retry-send", "reconcile"] as const)(
    "labels an approved order with next action %s and offers the retry instead of the decisions",
    async (nextAction) => {
      handleQueue({ orders: [approvedOrder("SEND_ERROR", nextAction)] });
      renderAt(path);

      const row = await findRow(first.customer.name);
      const queued = within(
        screen.getByRole("list", { name: "Pedidos aguardando" }),
      ).getAllByRole("button");

      expect(queued[0]).toHaveTextContent("Erro de envio");
      expect(row).toHaveTextContent(
        "Pedido aprovado, mas ainda não chegou ao ERP.",
      );
      expect(
        within(row).getByRole("button", { name: "Tentar de novo" }),
      ).toBeEnabled();
      expect(
        within(row).queryByRole("button", { name: "Aprovar" }),
      ).not.toBeInTheDocument();
      expect(
        within(row).queryByRole("button", { name: "Recusar" }),
      ).not.toBeInTheDocument();
    },
  );

  it("labels an approved order still being sent and offers no action", async () => {
    handleQueue({ orders: [approvedOrder("SENDING", "wait")] });
    renderAt(path);

    const row = await findRow(first.customer.name);
    const queued = within(
      screen.getByRole("list", { name: "Pedidos aguardando" }),
    ).getAllByRole("button");

    expect(queued[0]).toHaveTextContent("Enviando ao ERP");
    expect(queued[0]).not.toHaveTextContent("Erro de envio");
    for (const name of ["Aprovar", "Recusar", "Tentar de novo"]) {
      expect(
        within(row).queryByRole("button", { name }),
      ).not.toBeInTheDocument();
    }
  });

  it("resends the approval once, without a dialog, and shows the send screen", async () => {
    let answer: (response: Response) => void = () => undefined;
    const api = handleQueue({
      orders: [approvedOrder("SEND_ERROR", "retry-send"), second],
      approve: () =>
        new Promise<Response>((resolve) => {
          answer = resolve;
        }),
    });
    renderAt(path);
    const user = userEvent.setup();

    const row = await findRow(first.customer.name);
    const retry = within(row).getByRole("button", { name: "Tentar de novo" });
    fireEvent.click(retry);
    fireEvent.click(retry);

    expect(await screen.findByText("Enviando ao ERP")).toBeVisible();
    expect(screen.getByRole("heading", { name: "Envio ao ERP" })).toBeVisible();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    answer(HttpResponse.json(approvalResult("SENT_TO_ERP", 70002)));
    expect(
      await screen.findByText("Pedido registrado com sucesso"),
    ).toBeVisible();
    expect(screen.getByText("70002")).toBeVisible();
    expect(api.approvals).toEqual([first.id]);

    await user.click(screen.getByRole("button", { name: "Voltar à fila" }));
    expect(
      await screen.findByRole("heading", { name: "Fila do financeiro" }),
    ).toBeVisible();
  });

  it("says the order changed, keeps the queue and refreshes it when the retry conflicts", async () => {
    const api = handleQueue({
      orders: [approvedOrder("SEND_ERROR", "retry-send"), second],
      approve: decidedConflict,
    });
    renderAt(path);
    const user = userEvent.setup();

    const row = await findRow(first.customer.name);
    const readsBefore = api.reads;
    await user.click(
      within(row).getByRole("button", { name: "Tentar de novo" }),
    );

    expect(
      await screen.findByText("Este pedido mudou. A fila foi atualizada."),
    ).toBeVisible();
    expect(
      screen.getByRole("heading", { name: "Fila do financeiro" }),
    ).toBeVisible();
    expect(
      screen.queryByRole("heading", { name: "Envio ao ERP" }),
    ).not.toBeInTheDocument();
    await waitFor(() => expect(api.reads).toBeGreaterThan(readsBefore));
    expect(api.approvals).toEqual([first.id]);
  });

  it("offers the retry on the send screen when the approval did not reach the ERP", async () => {
    let attempts = 0;
    let answer: (response: Response) => void = () => undefined;
    const api = handleQueue({
      approve: () => {
        attempts += 1;
        if (attempts === 1) {
          return HttpResponse.json(approvalResult("SEND_ERROR", null));
        }

        return new Promise<Response>((resolve) => {
          answer = resolve;
        });
      },
    });
    renderAt(path);
    const user = userEvent.setup();

    const row = await findRow(first.customer.name);
    await user.click(within(row).getByRole("button", { name: "Aprovar" }));
    await user.click(
      await screen.findByRole("button", { name: "Aprovar e enviar ao ERP" }),
    );

    expect(
      await screen.findByText("Resultado ainda não confirmado"),
    ).toBeVisible();
    expect(
      screen.getByText(
        "Pedido aprovado, mas o ERP ainda não recebeu. Tente de novo.",
      ),
    ).toBeVisible();
    expect(
      screen.queryByText(/acompanha em Meus pedidos/i),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Tentar de novo" }));

    expect(await screen.findByText("Enviando ao ERP")).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Tentar de novo" }),
    ).not.toBeInTheDocument();
    answer(HttpResponse.json(approvalResult("SENT_TO_ERP", 70003)));
    expect(
      await screen.findByText("Pedido registrado com sucesso"),
    ).toBeVisible();
    expect(api.approvals).toEqual([first.id, first.id]);
  });

  it("offers the retry on the send screen for an uncertain answer", async () => {
    handleQueue({
      approve: () =>
        HttpResponse.json(approvalResult("SEND_ERROR", null, "reconcile")),
    });
    renderAt(path);
    const user = userEvent.setup();

    const row = await findRow(first.customer.name);
    await user.click(within(row).getByRole("button", { name: "Aprovar" }));
    await user.click(
      await screen.findByRole("button", { name: "Aprovar e enviar ao ERP" }),
    );

    expect(
      await screen.findByRole("button", { name: "Tentar de novo" }),
    ).toBeVisible();
  });

  it("offers no retry on the send screen when the answer has no recovery", async () => {
    handleQueue({
      approve: () =>
        HttpResponse.json(approvalResult("SEND_ERROR", null, "none")),
    });
    renderAt(path);
    const user = userEvent.setup();

    const row = await findRow(first.customer.name);
    await user.click(within(row).getByRole("button", { name: "Aprovar" }));
    await user.click(
      await screen.findByRole("button", { name: "Aprovar e enviar ao ERP" }),
    );

    expect(
      await screen.findByText("Resultado ainda não confirmado"),
    ).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Tentar de novo" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(/acompanha em Meus pedidos/i),
    ).not.toBeInTheDocument();
  });
});

// Opens the reject dialog of the first order and types the reason.
async function typeRejection(user: ReturnType<typeof userEvent.setup>) {
  const row = await findRow(first.customer.name);
  await user.click(within(row).getByRole("button", { name: "Recusar" }));
  const dialog = await screen.findByRole("dialog", {
    name: "Recusar pedido",
  });
  await user.type(within(dialog).getByLabelText(/motivo/i), "Sem limite");

  return dialog;
}

const uncertainApproval =
  "Não foi possível confirmar a aprovação agora. A fila foi atualizada; confira o pedido antes de tentar de novo.";

describe("finance queue PR #43 review fixes", () => {
  it("reads the order detail again after an approval, before it goes stale", async () => {
    handleQueue();
    const waiting: TrackedDetail = {
      ...sentDetail,
      id: first.id,
      status: "AWAITING_FINANCE",
      erpOrderNumber: null,
      erpTotalCents: null,
      history: [],
    };
    let detail = waiting;
    const detailReads: string[] = [];
    server.use(
      http.get(apiUrl("api/v1/orders/mine/:id"), ({ params }) => {
        detailReads.push(String(params.id));
        return HttpResponse.json(detail);
      }),
    );
    const router = renderAt(`/pedidos/${first.id}`);
    const user = userEvent.setup();
    expect(
      (await screen.findAllByText("Aguardando financeiro")).length,
    ).toBeGreaterThan(0);

    await act(() => router.navigate(path));
    const row = await findRow(first.customer.name);
    detail = { ...sentDetail, id: first.id, history: [] };
    await user.click(within(row).getByRole("button", { name: "Aprovar" }));
    await user.click(
      await screen.findByRole("button", { name: "Aprovar e enviar ao ERP" }),
    );
    expect(
      await screen.findByText("Pedido registrado com sucesso"),
    ).toBeVisible();

    await act(() => router.navigate(`/pedidos/${first.id}`));
    expect(
      (await screen.findAllByText("Enviado ao ERP")).length,
    ).toBeGreaterThan(0);
    expect(detailReads).toEqual([first.id, first.id]);
  });

  it("keeps the rejection dialog and the reason when the reject fails, and retries", async () => {
    let failing = true;
    const api = handleQueue({
      reject: () => (failing ? problem(503) : undefined),
    });
    renderAt(path);
    const user = userEvent.setup();

    const dialog = await typeRejection(user);
    await user.click(
      within(dialog).getByRole("button", { name: "Recusar pedido" }),
    );

    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      "Não foi possível registrar a decisão. Tente de novo.",
    );
    await pastExit();
    expect(
      screen.getByRole("dialog", { name: "Recusar pedido" }),
    ).toBeVisible();
    expect(within(dialog).getByLabelText(/motivo/i)).toHaveValue("Sem limite");

    failing = false;
    await user.click(
      within(dialog).getByRole("button", { name: "Recusar pedido" }),
    );
    expect(await screen.findByText(/pedido recusado/i)).toBeVisible();
    expect(api.rejections).toEqual([
      { id: first.id, body: { reason: "Sem limite" } },
      { id: first.id, body: { reason: "Sem limite" } },
    ]);
  });

  it("closes the rejection dialog when the order was already decided", async () => {
    handleQueue({ reject: notAwaitingFinance });
    renderAt(path);
    const user = userEvent.setup();

    const dialog = await typeRejection(user);
    await user.click(
      within(dialog).getByRole("button", { name: "Recusar pedido" }),
    );

    expect(await screen.findByText(/já foi decidido/i)).toBeVisible();
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
  });

  it.each([
    ["a network failure", () => HttpResponse.error()],
    ["a server failure", () => problem(503)],
  ])(
    "says the approval may be recorded after %s and reads the queue again",
    async (_name, answer) => {
      const api = handleQueue({ approve: answer });
      renderAt(path);
      const user = userEvent.setup();

      const row = await findRow(first.customer.name);
      const readsBefore = api.reads;
      await user.click(within(row).getByRole("button", { name: "Aprovar" }));
      await user.click(
        await screen.findByRole("button", {
          name: "Aprovar e enviar ao ERP",
        }),
      );

      expect(await screen.findByText(uncertainApproval)).toBeVisible();
      expect(
        screen.queryByText(
          "Não foi possível registrar a decisão. Tente de novo.",
        ),
      ).not.toBeInTheDocument();
      await waitFor(() => expect(api.reads).toBeGreaterThan(readsBefore));
    },
  );
});
