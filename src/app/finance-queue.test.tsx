import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import {
  approvalResult,
  waitingOrders,
} from "@/features/finance-queue/__tests__/fixtures";
import { server } from "@/shared/testing/msw/server";
import { apiUrl } from "@/shared/testing/test-api-client";

import { handleSession, problem, renderAt } from "./testing/router-harness";

const path = "/financeiro/fila";
const queueUrl = apiUrl("api/v1/orders/finance-queue");
const [first, second] = waitingOrders as [
  (typeof waitingOrders)[number],
  (typeof waitingOrders)[number],
];

// The queue answers the current list; each decision removes the order.
function handleQueue(
  options: {
    approve?: () => Response;
    reject?: () => Response;
  } = {},
) {
  handleSession("FINANCE");
  const api = {
    orders: [...waitingOrders],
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
    http.post(apiUrl("api/v1/orders/:id/approve"), ({ params }) => {
      const id = String(params.id);
      api.approvals.push(id);
      const answer = options.approve?.();
      if (answer) return answer;
      api.orders = api.orders.filter((order) => order.id !== id);
      return HttpResponse.json(approvalResult("SENT_TO_ERP", 70001));
    }),
    http.post(
      apiUrl("api/v1/orders/:id/reject"),
      async ({ params, request }) => {
        const id = String(params.id);
        api.rejections.push({ id, body: await request.json() });
        const answer = options.reject?.();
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

describe("finance queue page", () => {
  it("lists the waiting orders with the amounts and the justification", async () => {
    handleQueue();
    renderAt(path);

    expect(
      await screen.findByRole("heading", { name: "Fila do financeiro" }),
    ).toBeVisible();
    const row = await findRow(first.customer.name);
    expect(row).toHaveTextContent(first.customer.erpId);
    expect(row).toHaveTextContent("Ana Souza");
    expect(row).toHaveTextContent(/Total\s*R\$\s*20\.000,00/);
    expect(row).toHaveTextContent(/Limite disponível\s*R\$\s*15\.000,00/);
    expect(row).toHaveTextContent(/Excedente\s*R\$\s*5\.000,00/);
    expect(row).toHaveTextContent("Cliente paga na sexta");
    expect(row).toHaveTextContent(/09\/12\/2026 às 10:00/);
    const other = await findRow(second.customer.name);
    expect(other).toHaveTextContent("Sem vendedor");
    expect(other).toHaveTextContent("Bruno Lima");
    const rows = screen.getAllByRole("article");
    expect(rows[0]).toBe(row);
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
      name: /Aprovar o pedido/,
    });
    expect(api.approvals).toEqual([]);
    await user.click(
      within(dialog).getByRole("button", { name: "Aprovar e enviar ao ERP" }),
    );

    expect(await screen.findByText(/70001/)).toBeVisible();
    expect(screen.getByText(/aprovado e enviado ao ERP/i)).toBeVisible();
    expect(api.approvals).toEqual([first.id]);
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
      await screen.findByText(/aprovado, mas o ERP ainda não recebeu/i),
    ).toBeVisible();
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
      name: /Recusar o pedido/,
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
});
