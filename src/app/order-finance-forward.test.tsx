import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  detergent,
  firstDraft,
  soap,
} from "@/features/orders/__tests__/fixtures";
import { formatCents } from "@/features/orders/lib/format";
import {
  afterPriceChange,
  confirmationId,
  loadedRevision,
  nextRevision,
  pendingReview,
  priceChange,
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

import {
  buildUser,
  handleIdentity,
  handleSession,
  problem,
  renderAt,
  signInHeading,
} from "./testing/router-harness";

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
  forwardAnswer?: () => Response | undefined | Promise<Response>,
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
        (await forwardAnswer?.()) ??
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
  it.each(["SELLER", "MANAGER"])(
    "sends the revision and the trimmed justification as a %s, then opens the order",
    async (role) => {
      handleIdentity(() => HttpResponse.json(buildUser(role)));
      const forwards = handleBlockedDraft();
      server.use(...trackedOrdersApi({ details: [waitingDetail] }).handlers);
      const router = renderAt(editorPath);
      const user = userEvent.setup();

      await user.click(
        await screen.findByRole("button", { name: forwardName }),
      );
      const dialog = await screen.findByRole("dialog", { name: forwardName });
      const send = within(dialog).getByRole("button", { name: forwardName });
      expect(send).toBeDisabled();

      await user.type(
        within(dialog).getByLabelText(justificationLabel),
        "  Cliente paga na sexta  ",
      );
      await user.click(send);

      await waitFor(() =>
        expect(router.state.location.pathname).toBe(
          `/pedidos/${firstDraft.id}`,
        ),
      );
      expect(forwards).toEqual([
        {
          draftRevision: loadedRevision,
          justification: "Cliente paga na sexta",
        },
      ]);
      expect(
        (await screen.findAllByText("Aguardando financeiro")).length,
      ).toBeGreaterThan(0);
    },
  );

  it("reads the draft and its send again after the forward", async () => {
    let forwarded = false;
    handleBlockedDraft(insufficient, () => {
      forwarded = true;
      return undefined;
    });
    server.use(...trackedOrdersApi({ details: [waitingDetail] }).handlers);
    // Records each read; once forwarded, the order is no longer a draft.
    const reads: string[] = [];
    server.use(
      http.get(draftUrl, () => {
        reads.push("draft");
        return forwarded
          ? HttpResponse.json(problemBody("order-not-editable"), {
              status: 409,
              headers: { "Content-Type": "application/problem+json" },
            })
          : undefined;
      }),
      http.get(`${draftUrl}/send`, () => {
        reads.push("send");
        return forwarded
          ? HttpResponse.json(
              snapshot({ status: "AWAITING_FINANCE", draftRevision: null }),
            )
          : undefined;
      }),
    );
    const router = renderAt(editorPath);
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: forwardName }));
    const dialog = await screen.findByRole("dialog", { name: forwardName });
    await user.type(within(dialog).getByLabelText(justificationLabel), "Ok");
    const draftsBefore = reads.filter((read) => read === "draft").length;
    const sendsBefore = reads.filter((read) => read === "send").length;
    await user.click(within(dialog).getByRole("button", { name: forwardName }));

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(`/pedidos/${firstDraft.id}`),
    );
    expect(reads.filter((read) => read === "draft").length).toBeGreaterThan(
      draftsBefore,
    );
    expect(reads.filter((read) => read === "send").length).toBeGreaterThan(
      sendsBefore,
    );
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
      await screen.findByText(
        /este pedido não pode mais ser encaminhado ao financeiro/i,
      ),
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

// An amount as a pattern: the currency symbol and the spacing are literal.
const asPattern = (text: string) =>
  text.replace(/[$.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s/g, "\\s");

const problemJson = { "Content-Type": "application/problem+json" };

function refusal(code: string, fields: object = {}, status = 409) {
  return () =>
    HttpResponse.json(problemBody(code as ProblemCode, fields, status), {
      status,
      headers: problemJson,
    });
}

// The order is no longer a draft once finance has it.
const notEditable = () =>
  HttpResponse.json(problemBody("order-not-editable", {}, 409), {
    status: 409,
    headers: problemJson,
  });

// jsdom has no native Escape handling for dialogs: the dialog `cancel` event
// stands for the key.
function pressEscape(dialog: HTMLElement) {
  fireEvent(dialog, new Event("cancel", { cancelable: true }));
}

// Longer than the dialog's exit, so a wrongly started close has finished.
const pastExit = () => new Promise((resolve) => setTimeout(resolve, 250));

// Reads of the draft, counted; once `moved` is set the draft is no longer one.
function watchDraft(state: { moved: boolean }) {
  const reads = { count: 0 };
  server.use(
    http.get(draftUrl, () => {
      reads.count += 1;

      return state.moved ? notEditable() : HttpResponse.json(sendDraft);
    }),
  );

  return reads;
}

async function openForward(justification = "Ok") {
  const user = userEvent.setup();

  await user.click(await screen.findByRole("button", { name: forwardName }));
  const dialog = await screen.findByRole("dialog", { name: forwardName });
  await user.type(
    within(dialog).getByLabelText(justificationLabel),
    justification,
  );

  return { user, dialog };
}

describe("forwarding PR review fixes", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("keeps the dialog open while the forward request is open", async () => {
    let answer: (response: Response) => void = () => undefined;
    const forwards = handleBlockedDraft(
      insufficient,
      () =>
        new Promise<Response>((resolve) => {
          answer = resolve;
        }),
    );
    server.use(...trackedOrdersApi({ details: [waitingDetail] }).handlers);
    const router = renderAt(editorPath);
    const { user, dialog } = await openForward();

    await user.click(within(dialog).getByRole("button", { name: forwardName }));
    await waitFor(() => expect(forwards).toHaveLength(1));

    expect(
      within(dialog).getByRole("button", { name: "Cancelar" }),
    ).toBeDisabled();
    pressEscape(dialog);
    await pastExit();
    expect(screen.getByRole("dialog", { name: forwardName })).toBeVisible();
    expect(dialog).not.toHaveAttribute("data-closing");

    answer(
      HttpResponse.json({
        orderId: firstDraft.id,
        status: "AWAITING_FINANCE",
        justification: "Ok",
      }),
    );
    await waitFor(() =>
      expect(router.state.location.pathname).toBe(`/pedidos/${firstDraft.id}`),
    );
  });

  it("waits as long as a send to the ERP before giving up", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let answer: (response: Response) => void = () => undefined;
    const forwards = handleBlockedDraft(
      insufficient,
      () =>
        new Promise<Response>((resolve) => {
          answer = resolve;
        }),
    );
    server.use(...trackedOrdersApi({ details: [waitingDetail] }).handlers);
    const router = renderAt(editorPath);
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

    await user.click(await screen.findByRole("button", { name: forwardName }));
    const dialog = await screen.findByRole("dialog", { name: forwardName });
    await user.type(within(dialog).getByLabelText(justificationLabel), "Ok");
    await user.click(within(dialog).getByRole("button", { name: forwardName }));
    await waitFor(() => expect(forwards).toHaveLength(1));

    // The default request timeout is 10 s; the server answers after 12 s.
    await vi.advanceTimersByTimeAsync(12_000);
    answer(
      HttpResponse.json({
        orderId: firstDraft.id,
        status: "AWAITING_FINANCE",
        justification: "Ok",
      }),
    );

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(`/pedidos/${firstDraft.id}`),
    );
  });

  describe("with new ERP prices waiting for confirmation", () => {
    // The synchronized credit blocks the send, so the builder hides the
    // price review and the forward carries the confirmation.
    function handlePricedBlock() {
      const forwards = handleBlockedDraft();
      server.use(
        http.get(draftUrl, () =>
          HttpResponse.json({
            ...afterPriceChange,
            creditDecision: { kind: "insufficient-credit", excessCents: 600 },
          }),
        ),
        http.get(`${draftUrl}/send`, () => HttpResponse.json(pendingReview)),
      );
      server.use(...trackedOrdersApi({ details: [waitingDetail] }).handlers);

      return forwards;
    }

    it("lists each changed item with the previous and the new price", async () => {
      handlePricedBlock();
      renderAt(editorPath);
      const user = userEvent.setup();

      await user.click(
        await screen.findByRole("button", { name: forwardName }),
      );
      const dialog = await screen.findByRole("dialog", { name: forwardName });

      for (const [product, item] of [
        [soap, priceChange.items[0]!],
        [detergent, priceChange.items[1]!],
      ] as const) {
        const previous = formatCents(item.oldUnitPriceCents);
        const next = formatCents(item.newUnitPriceCents);

        expect(dialog).toHaveTextContent(
          new RegExp(
            `${product.description}.*${asPattern(previous)}.*${asPattern(next)}`,
            "s",
          ),
        );
      }
      expect(dialog).toHaveTextContent(/confirma os novos preços/i);
    });

    it("sends the price confirmation with the forward", async () => {
      const forwards = handlePricedBlock();
      const router = renderAt(editorPath);
      const user = userEvent.setup();

      await user.click(
        await screen.findByRole("button", { name: forwardName }),
      );
      const dialog = await screen.findByRole("dialog", { name: forwardName });
      await user.type(
        within(dialog).getByLabelText(justificationLabel),
        "Cliente paga na sexta",
      );
      await user.click(
        within(dialog).getByRole("button", { name: forwardName }),
      );

      await waitFor(() =>
        expect(router.state.location.pathname).toBe(
          `/pedidos/${firstDraft.id}`,
        ),
      );
      expect(forwards).toEqual([
        {
          draftRevision: nextRevision,
          justification: "Cliente paga na sexta",
          priceConfirmationId: confirmationId,
        },
      ]);
    });
  });

  it("re-reads the draft and asks to review the prices when they changed", async () => {
    handleBlockedDraft(
      insufficient,
      refusal("order-price-changed", { priceChange }),
    );
    const state = { moved: false };
    const reads = watchDraft(state);
    const router = renderAt(editorPath);
    const { user, dialog } = await openForward();
    const before = reads.count;

    await user.click(within(dialog).getByRole("button", { name: forwardName }));

    expect(
      await screen.findByText(
        "Os preços mudaram no ERP. Revise os novos preços antes de encaminhar.",
      ),
    ).toBeVisible();
    await waitFor(() => expect(reads.count).toBeGreaterThan(before));
    expect(router.state.location.pathname).toBe(editorPath);
  });

  it("re-reads the draft and asks to review it when the draft changed", async () => {
    handleBlockedDraft(insufficient, refusal("order-draft-changed"));
    const state = { moved: false };
    const reads = watchDraft(state);
    const router = renderAt(editorPath);
    const { user, dialog } = await openForward();
    const before = reads.count;

    await user.click(within(dialog).getByRole("button", { name: forwardName }));

    expect(
      await screen.findByText(/revise os itens antes de encaminhar/i),
    ).toBeVisible();
    await waitFor(() => expect(reads.count).toBeGreaterThan(before));
    expect(router.state.location.pathname).toBe(editorPath);
  });

  it("re-reads the draft and keeps it when the forward is refused", async () => {
    handleBlockedDraft(insufficient, refusal("order-not-forwardable"));
    const state = { moved: false };
    const reads = watchDraft(state);
    const router = renderAt(editorPath);
    const { user, dialog } = await openForward();
    const before = reads.count;

    await user.click(within(dialog).getByRole("button", { name: forwardName }));

    expect(
      await screen.findByText(
        "Este pedido não pode mais ser encaminhado ao financeiro.",
      ),
    ).toBeVisible();
    await waitFor(() => expect(reads.count).toBeGreaterThan(before));
    expect(router.state.location.pathname).toBe(editorPath);
    // The opener and the dialog's action: the draft is still being edited.
    expect(
      screen.getAllByRole("button", { name: forwardName }).length,
    ).toBeGreaterThan(0);
  });

  it("opens the order when a refused forward finds it is no longer a draft", async () => {
    const state = { moved: false };
    handleBlockedDraft(insufficient, () => {
      state.moved = true;

      return refusal("order-not-forwardable")();
    });
    watchDraft(state);
    server.use(...trackedOrdersApi({ details: [waitingDetail] }).handlers);
    const router = renderAt(editorPath);
    const { user, dialog } = await openForward();

    await user.click(within(dialog).getByRole("button", { name: forwardName }));

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(`/pedidos/${firstDraft.id}`),
    );
  });

  it("opens the order when the result is unknown and it is no longer a draft", async () => {
    const state = { moved: false };
    handleBlockedDraft(insufficient, () => {
      state.moved = true;

      return HttpResponse.error();
    });
    watchDraft(state);
    server.use(...trackedOrdersApi({ details: [waitingDetail] }).handlers);
    const router = renderAt(editorPath);
    const { user, dialog } = await openForward();

    await user.click(within(dialog).getByRole("button", { name: forwardName }));

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(`/pedidos/${firstDraft.id}`),
    );
  });

  it("says the forward could not be confirmed when the order is still a draft", async () => {
    handleBlockedDraft(insufficient, () => HttpResponse.error());
    const state = { moved: false };
    const reads = watchDraft(state);
    const router = renderAt(editorPath);
    const { user, dialog } = await openForward();
    const before = reads.count;

    await user.click(within(dialog).getByRole("button", { name: forwardName }));

    expect(
      await screen.findByText(
        "Não foi possível confirmar o encaminhamento. Tente de novo.",
      ),
    ).toBeVisible();
    await waitFor(() => expect(reads.count).toBeGreaterThan(before));
    expect(router.state.location.pathname).toBe(editorPath);
  });

  it("follows the session handling when the forward answers 401", async () => {
    const { session } = handleSession("SELLER");
    handleBlockedDraft(insufficient, () => {
      session.active = false;

      return problem(401);
    });
    renderAt(editorPath);
    const { user, dialog } = await openForward();

    await user.click(within(dialog).getByRole("button", { name: forwardName }));

    expect(
      await screen.findByRole("heading", { name: signInHeading }),
    ).toBeVisible();
  });
});
