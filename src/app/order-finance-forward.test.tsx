import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";

import { firstDraft } from "@/features/orders/__tests__/fixtures";
import { formatCents } from "@/features/orders/lib/format";
import {
  loadedRevision,
  problemBody,
  sendDraft,
  snapshot,
} from "@/features/orders/__tests__/send-fixtures";
import type {
  CreditBlock,
  ProblemCode,
} from "@/features/orders/__tests__/send-fixtures";
import {
  ana,
  sentDetail,
} from "@/features/orders/__tests__/tracked-order-fixtures";
import type { TrackedDetail } from "@/features/orders/__tests__/tracked-order-fixtures";
import { trackedOrdersApi } from "@/features/orders/__tests__/tracked-order-handlers";
import { server } from "@/shared/testing/msw/server";
import { apiUrl } from "@/shared/testing/test-api-client";

import { buildUser, handleIdentity, renderAt } from "./testing/router-harness";

const draftUrl = apiUrl(`api/v1/orders/${firstDraft.id}`);
const editorPath = `/pedidos/${firstDraft.id}/editar`;
const forwardName = "Encaminhar ao financeiro";
const justificationLabel = /justificativa/i;

const insufficient: CreditBlock = {
  kind: "insufficient-credit",
  totalCents: 1500,
  availableCreditCents: 900,
  excessCents: 600,
};

const finance = { id: "30000000-0000-4000-8000-000000000009", name: "Sérgio" };

// Each amount sits beside its own term in the dialog's summary.
function expectJudgedAmounts(
  dialog: HTMLElement,
  amounts: { totalCents: number; excessCents: number },
) {
  const summary = within(dialog);
  const valueOf = (term: string) =>
    summary.getByText(term).nextElementSibling?.textContent;

  expect(summary.getByText(sendDraft.customer.name)).toBeVisible();
  expect(valueOf("Valor total do pedido")).toBe(
    formatCents(amounts.totalCents),
  );
  expect(valueOf("Excedente de crédito")).toBe(
    formatCents(amounts.excessCents),
  );
  expect(summary.queryByText("Crédito disponível")).not.toBeInTheDocument();
}

// The draft whose persisted send was refused, and the forward route.
function handleBlockedDraft(
  creditDecision: CreditBlock = insufficient,
  forwardAnswer?: () => Response,
) {
  const forwards: unknown[] = [];
  server.use(
    http.get(apiUrl("api/v1/sync/status"), () =>
      HttpResponse.json({}, { status: 500 }),
    ),
    http.get(draftUrl, () => HttpResponse.json(sendDraft)),
    http.get(`${draftUrl}/send`, () =>
      HttpResponse.json(
        snapshot({
          outcome: { code: "order-credit-blocked", creditDecision },
        }),
      ),
    ),
    http.post(`${draftUrl}/forward`, async ({ request }) => {
      forwards.push(await request.json());

      return (
        forwardAnswer?.() ??
        HttpResponse.json({
          orderId: firstDraft.id,
          status: "AWAITING_FINANCE",
          justification: "Cliente paga na sexta",
        })
      );
    }),
  );

  return forwards;
}

const waitingDetail: TrackedDetail = {
  ...sentDetail,
  id: firstDraft.id,
  status: "AWAITING_FINANCE",
  erpOrderNumber: null,
  erpTotalCents: null,
  justification: "Cliente paga na sexta",
  rejectionReason: null,
  history: [
    {
      occurredAt: "2026-12-09T13:00:00.000Z",
      previousStatus: "DRAFT",
      nextStatus: "AWAITING_FINANCE",
      reason: "finance-forwarded",
      actor: ana,
    },
  ],
};

beforeEach(() => {
  handleIdentity(() => HttpResponse.json(buildUser("SELLER")));
});

describe("forwarding a credit-blocked draft to finance", () => {
  it("sends the revision and the trimmed justification, then opens the order", async () => {
    const forwards = handleBlockedDraft();
    server.use(...trackedOrdersApi({ details: [waitingDetail] }).handlers);
    const router = renderAt(editorPath);
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: forwardName }));
    const dialog = await screen.findByRole("dialog", { name: forwardName });
    const send = within(dialog).getByRole("button", { name: forwardName });
    expect(send).toBeDisabled();

    await user.type(
      within(dialog).getByLabelText(justificationLabel),
      "  Cliente paga na sexta  ",
    );
    await user.click(send);

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(`/pedidos/${firstDraft.id}`),
    );
    expect(forwards).toEqual([
      { draftRevision: loadedRevision, justification: "Cliente paga na sexta" },
    ]);
    expect(
      (await screen.findAllByText("Aguardando financeiro")).length,
    ).toBeGreaterThan(0);
  });

  it("sends once on a repeated confirmation", async () => {
    const forwards = handleBlockedDraft();
    server.use(...trackedOrdersApi({ details: [waitingDetail] }).handlers);
    const router = renderAt(editorPath);
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: forwardName }));
    const dialog = await screen.findByRole("dialog", { name: forwardName });
    await user.type(within(dialog).getByLabelText(justificationLabel), "Ok");
    const confirm = within(dialog).getByRole("button", { name: forwardName });
    fireEvent.click(confirm);
    fireEvent.click(confirm);

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(`/pedidos/${firstDraft.id}`),
    );
    expect(forwards).toHaveLength(1);
  });

  it("shows the customer and the amounts finance will judge", async () => {
    handleBlockedDraft();
    renderAt(editorPath);
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: forwardName }));
    const dialog = await screen.findByRole("dialog", { name: forwardName });

    expectJudgedAmounts(dialog, {
      totalCents: 1500,
      excessCents: 600,
    });
  });

  it("closes on cancel without sending and returns to the forward button", async () => {
    const forwards = handleBlockedDraft();
    renderAt(editorPath);
    const user = userEvent.setup();
    const opener = await screen.findByRole("button", { name: forwardName });

    await user.click(opener);
    const dialog = await screen.findByRole("dialog", { name: forwardName });
    await user.click(within(dialog).getByRole("button", { name: "Cancelar" }));

    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: forwardName }),
      ).not.toBeInTheDocument(),
    );
    expect(opener).toHaveFocus();
    expect(forwards).toEqual([]);
  });

  it("is not offered when the customer is not active", async () => {
    handleBlockedDraft({
      kind: "customer-not-active",
      customerStatus: "INACTIVE",
    } as CreditBlock);
    renderAt(editorPath);

    await screen.findByText(/envio bloqueado/i);
    expect(
      screen.queryByRole("button", { name: forwardName }),
    ).not.toBeInTheDocument();
  });

  it("keeps the forward disabled for a blank justification", async () => {
    const forwards = handleBlockedDraft();
    renderAt(editorPath);
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: forwardName }));
    const dialog = await screen.findByRole("dialog", { name: forwardName });
    await user.type(within(dialog).getByLabelText(justificationLabel), "   ");

    expect(
      within(dialog).getByRole("button", { name: forwardName }),
    ).toBeDisabled();
    expect(forwards).toEqual([]);
  });

  it("explains a refused forward and keeps the draft", async () => {
    handleBlockedDraft(insufficient, () =>
      HttpResponse.json(
        problemBody("order-not-forwardable" as ProblemCode, {}, 409),
        {
          status: 409,
          headers: { "Content-Type": "application/problem+json" },
        },
      ),
    );
    const router = renderAt(editorPath);
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: forwardName }));
    const dialog = await screen.findByRole("dialog", { name: forwardName });
    await user.type(within(dialog).getByLabelText(justificationLabel), "Ok");
    await user.click(within(dialog).getByRole("button", { name: forwardName }));

    expect(
      await screen.findByText(/não foi possível encaminhar/i),
    ).toBeVisible();
    expect(router.state.location.pathname).toBe(editorPath);
  });
});

describe("forwarding a draft blocked by the synchronized credit", () => {
  // No send refusal: only the synchronized credit blocks the send.
  function handleSyncBlocked(forwardAnswer?: () => Response) {
    const forwards = handleBlockedDraft(insufficient, forwardAnswer);
    server.use(
      http.get(draftUrl, () =>
        HttpResponse.json({
          ...sendDraft,
          availableCreditCents: sendDraft.totalCents - 600,
          creditDecision: { kind: "insufficient-credit", excessCents: 600 },
        }),
      ),
      http.get(`${draftUrl}/send`, () => HttpResponse.json(snapshot())),
    );
    return forwards;
  }

  it("shows the amounts of the saved draft", async () => {
    handleSyncBlocked();
    renderAt(editorPath);
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: forwardName }));
    const dialog = await screen.findByRole("dialog", { name: forwardName });

    expectJudgedAmounts(dialog, {
      totalCents: sendDraft.totalCents,
      excessCents: 600,
    });
  });

  it("offers the forward while the send stays disabled", async () => {
    const forwards = handleSyncBlocked();
    server.use(...trackedOrdersApi({ details: [waitingDetail] }).handlers);
    const router = renderAt(editorPath);
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: forwardName }));
    expect(
      screen.getByRole("button", { name: /enviar ao erp/i }),
    ).toHaveAttribute("aria-disabled", "true");
    const dialog = await screen.findByRole("dialog", { name: forwardName });
    await user.type(
      within(dialog).getByLabelText(justificationLabel),
      "Cliente paga na sexta",
    );
    await user.click(within(dialog).getByRole("button", { name: forwardName }));

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(`/pedidos/${firstDraft.id}`),
    );
    expect(forwards).toEqual([
      { draftRevision: loadedRevision, justification: "Cliente paga na sexta" },
    ]);
  });

  it("asks to try again later when the credit cannot be checked", async () => {
    handleSyncBlocked(() =>
      HttpResponse.json(
        problemBody("order-credit-unavailable" as ProblemCode, {}, 503),
        {
          status: 503,
          headers: { "Content-Type": "application/problem+json" },
        },
      ),
    );
    const router = renderAt(editorPath);
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: forwardName }));
    const dialog = await screen.findByRole("dialog", { name: forwardName });
    await user.type(within(dialog).getByLabelText(justificationLabel), "Ok");
    await user.click(within(dialog).getByRole("button", { name: forwardName }));

    expect(
      await screen.findByText(/não foi possível consultar o crédito atual/i),
    ).toBeVisible();
    expect(router.state.location.pathname).toBe(editorPath);
  });
});

describe("finance decision in the order detail", () => {
  it("shows the justification, the rejection reason and who rejected", async () => {
    const rejected: TrackedDetail = {
      ...waitingDetail,
      status: "REJECTED",
      rejectionReason: "Cliente com títulos vencidos",
      history: [
        ...waitingDetail.history,
        {
          occurredAt: "2026-12-09T15:00:00.000Z",
          previousStatus: "AWAITING_FINANCE",
          nextStatus: "REJECTED",
          reason: "finance-rejected",
          actor: finance,
        },
      ],
    };
    server.use(...trackedOrdersApi({ details: [rejected] }).handlers);
    renderAt(`/pedidos/${rejected.id}`);

    expect(
      await screen.findByText("Cliente com títulos vencidos"),
    ).toBeVisible();
    expect(screen.getByText("Cliente paga na sexta")).toBeVisible();
    expect(screen.getAllByText("Recusado").length).toBeGreaterThan(0);
    expect(screen.getByText("Encaminhado ao financeiro")).toBeVisible();
    expect(screen.getByText("Recusado pelo financeiro")).toBeVisible();
    const analysis = screen.getByRole("region", {
      name: "Análise do financeiro",
    });
    expect(analysis).toHaveTextContent(
      /Encaminhado por .+ em 09\/12\/2026 10:00/,
    );
    expect(analysis).toHaveTextContent(
      /Recusado por Sérgio em 09\/12\/2026 12:00/,
    );
  });

  it("names the approval step before the send steps", async () => {
    const approved: TrackedDetail = {
      ...sentDetail,
      justification: "Cliente paga na sexta",
      rejectionReason: null,
      history: [
        waitingDetail.history[0]!,
        {
          occurredAt: "2026-12-09T14:00:00.000Z",
          previousStatus: "AWAITING_FINANCE",
          nextStatus: "APPROVED",
          reason: "finance-approved",
          actor: finance,
        },
        ...sentDetail.history.slice(1),
      ],
    };
    server.use(...trackedOrdersApi({ details: [approved] }).handlers);
    renderAt(`/pedidos/${approved.id}`);

    expect(await screen.findByText("Aprovado pelo financeiro")).toBeVisible();
    expect(screen.queryByText(/Motivo da recusa/i)).not.toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "Análise do financeiro" }),
    ).toHaveTextContent(/Aprovado por Sérgio em 09\/12\/2026 11:00/);
  });
});
