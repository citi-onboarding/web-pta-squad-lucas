import { act, cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  buildDraft,
  buildItem,
  detergent,
  firstDraft,
  soap,
} from "@/features/orders/__tests__/fixtures";
import {
  afterPriceChange,
  beforePriceChange,
  confirmationId,
  erpOrderNumber,
  latestConfirmationId,
  loadedRevision,
  nextRevision,
  pendingReview,
  priceChange,
  problemBody,
  refused,
  retryable,
  sendDraft,
  sending,
  sent,
  snapshot,
  uncertain,
} from "@/features/orders/__tests__/send-fixtures";
import type {
  CreditBlock,
  ProblemCode,
  Reason,
  Snapshot,
  Violation,
} from "@/features/orders/__tests__/send-fixtures";
import { env } from "@/shared/lib/env/env";
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";

import {
  buildUser,
  handleIdentity,
  problem,
  renderAt as renderRoute,
} from "./testing/router-harness";

const apiUrl = (path: string) => new URL(path, env.VITE_API_URL).toString();
const draftUrl = apiUrl(`api/v1/orders/${firstDraft.id}`);
const editorPath = `/pedidos/${firstDraft.id}/editar`;

const submitName = /enviar ao erp/i;
const confirmName = "Confirmar novos preços e enviar";
const backName = "Voltar ao pedido";
const retryName = "Tentar de novo";
const priceTitle = /Preços mudaram no ERP/;
const sendingText = /Enviando ao ERP/;
const uncertainText = /Não foi possível confirmar o envio ao ERP/;
const errorText = /Erro de envio/;
const unavailableDraft = /rascunho está indisponível/i;
const erpNumber = new RegExp(`\\b${erpOrderNumber}\\b`);

type Answer = () => Response | Promise<Response>;
type ServerDraft = typeof sendDraft;

const json =
  (body: object, status = 200): Answer =>
  () =>
    HttpResponse.json(body, { status });

const refusal = (code: ProblemCode, fields: object = {}, status = 409) =>
  json(problemBody(code, fields, status), status);

const never: Answer = async () => {
  await delay("infinite");

  return problem(500);
};

// Simulated API. `state.snapshot` is the persisted submission state; reads of it
// never change it. Each POST consumes the next queued answer.
function handleOrder(
  initial: { draft?: ServerDraft; snapshot?: Snapshot } = {},
) {
  const api = {
    draft: initial.draft ?? sendDraft,
    snapshot: initial.snapshot ?? snapshot(),
    posts: [] as unknown[],
    postAnswers: [] as Answer[],
    statusReads: 0,
    statusAnswer: null as Answer | null,
    saveResponses: [] as ServerDraft[],
  };

  server.use(
    http.get(apiUrl("api/v1/sync/status"), () => problem(500)),
    http.get(draftUrl, () =>
      api.snapshot.status === "DRAFT"
        ? HttpResponse.json(api.draft)
        : HttpResponse.json(problemBody("order-not-editable"), { status: 409 }),
    ),
    http.put(`${draftUrl}/items`, () => {
      const next = api.saveResponses.shift();

      if (!next) {
        return problem(500);
      }

      api.draft = next;

      return HttpResponse.json(next);
    }),
    http.get(`${draftUrl}/send`, () => {
      api.statusReads += 1;

      return api.statusAnswer?.() ?? HttpResponse.json(api.snapshot);
    }),
    http.post(`${draftUrl}/send`, async ({ request }) => {
      api.posts.push(await request.json());

      return api.postAnswers.shift()?.() ?? problem(500);
    }),
  );

  return api;
}

type Api = ReturnType<typeof handleOrder>;

// A POST that persists the new state and answers with it.
const accept =
  (api: Api, next: Snapshot): Answer =>
  () => {
    api.snapshot = next;

    return HttpResponse.json(next);
  };

// The ERP reports new prices: the draft is repriced and the review persisted.
const reprice =
  (api: Api): Answer =>
  () => {
    api.draft = afterPriceChange;
    api.snapshot = pendingReview;

    return refusal("order-price-changed", { priceChange })();
  };

const findSubmit = () => screen.findByRole("button", { name: submitName });
const querySubmit = () => screen.queryByRole("button", { name: submitName });
const queryRetry = () => screen.queryByRole("button", { name: retryName });
const queryEditor = () => screen.queryByRole("spinbutton");
const findDialog = () => screen.findByRole("dialog", { name: priceTitle });

async function click(name: string | RegExp) {
  await userEvent.setup().click(await screen.findByRole("button", { name }));
}

async function findAnnounced(text: RegExp) {
  return waitFor(() => {
    const region = screen
      .queryAllByText(text)
      .map((node) =>
        node.closest('[role="status"], [role="alert"], [aria-live]'),
      )
      .find((node) => node !== null);

    expect(region, `announced ${String(text)}`).toBeTruthy();

    return region as HTMLElement;
  });
}

// Gives a wrongly scheduled request or render time to happen.
const settle = () => act(() => delay(100));

beforeEach(() => {
  handleIdentity(() => HttpResponse.json(buildUser("SELLER")));
});

const queryClients = new Set<ReturnType<typeof createQueryClient>>();

function renderAt(path: string, queryClient = createQueryClient()) {
  queryClients.add(queryClient);

  return renderRoute(path, queryClient);
}

afterEach(() => {
  vi.useRealTimers();
  // A held POST times out after its test; with an empty cache it reads nothing.
  cleanup();
  queryClients.forEach((queryClient) => queryClient.clear());
  queryClients.clear();
});

describe("submitting a saved draft", () => {
  it("sends the opaque revision once on repeated activation", async () => {
    const api = handleOrder();
    api.postAnswers = [never];
    renderAt(editorPath);

    await userEvent.setup().dblClick(await findSubmit());

    await findAnnounced(sendingText);
    expect(api.posts).toEqual([{ draftRevision: loadedRevision }]);
  });

  it("sends the revision of the latest saved change", async () => {
    const api = handleOrder();
    api.saveResponses = [{ ...sendDraft, draftRevision: nextRevision }];
    api.postAnswers = [never];
    const user = userEvent.setup();
    renderAt(editorPath);
    const input = await screen.findByRole("spinbutton", {
      name: /Sample Soap/,
    });
    await user.clear(input);
    await user.paste("4");
    await user.tab();
    await screen.findByText("Alterações salvas");

    await user.click(await findSubmit());

    await waitFor(() =>
      expect(api.posts).toEqual([{ draftRevision: nextRevision }]),
    );
  });

  it("shows the ERP number of an accepted order and closes editing", async () => {
    const api = handleOrder();
    api.postAnswers = [accept(api, sent)];
    renderAt(editorPath);

    await click(submitName);

    await findAnnounced(erpNumber);
    expect(queryEditor()).not.toBeInTheDocument();
    expect(querySubmit()).not.toBeInTheDocument();
  });

  it("reloads a draft that changed before the claim without resending", async () => {
    const api = handleOrder();
    api.postAnswers = [
      () => {
        api.draft = {
          ...buildDraft(firstDraft.id, [buildItem(soap, 2)], 2000),
          draftRevision: nextRevision,
        };

        return refusal("order-draft-changed")();
      },
    ];
    renderAt(editorPath);

    await click(submitName);

    await waitFor(() => expect(queryEditor()).toHaveValue(2));
    expect(await findSubmit()).toBeEnabled();
    expect(api.posts).toHaveLength(1);
  });

  it("reads the status when the order is no longer editable", async () => {
    const api = handleOrder();
    api.postAnswers = [
      () => {
        api.snapshot = sent;

        return refusal("order-not-editable")();
      },
    ];
    renderAt(editorPath);

    await click(submitName);

    await findAnnounced(erpNumber);
    expect(queryEditor()).not.toBeInTheDocument();
    expect(api.posts).toHaveLength(1);
  });
});

describe("wire contract", () => {
  it.each([
    ["a missing revision", undefined],
    ["an empty revision", ""],
    ["a numeric revision", 7],
  ])("treats a draft with %s as a failed load", async (_case, revision) => {
    handleOrder({
      draft: { ...sendDraft, draftRevision: revision as string },
    });
    renderAt(editorPath);

    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Não foi possível carregar o rascunho.",
      ),
    );
    expect(querySubmit()).not.toBeInTheDocument();
  });

  it.each<[string, object]>([
    ["an unknown status", { status: "SHIPPED" }],
    ["an unknown next action", { nextAction: "resend" }],
    ["a textual ERP number", { erpOrderNumber: String(erpOrderNumber) }],
    ["a fractional total", { reviewedTotalCents: 1500.5 }],
    ["a missing price flag", { erpPriceDiffers: undefined }],
    ["a malformed order ID", { orderId: "order-1" }],
  ])(
    "reads the persisted state after a response with %s",
    async (_case, broken) => {
      const api = handleOrder();
      api.postAnswers = [
        () => {
          api.snapshot = sending;

          return HttpResponse.json({ ...sent, ...broken });
        },
      ];
      renderAt(editorPath);

      await click(submitName);

      await findAnnounced(sendingText);
      expect(screen.queryByText(erpNumber)).not.toBeInTheDocument();
      expect(api.posts).toHaveLength(1);
    },
  );
});

describe("credit and item refusals", () => {
  it("shows the amounts of a current limit block until the draft changes", async () => {
    const creditDecision: CreditBlock = {
      kind: "insufficient-credit",
      totalCents: 1500,
      availableCreditCents: 900,
      excessCents: 600,
    };
    const api = handleOrder();
    api.postAnswers = [refusal("order-credit-blocked", { creditDecision })];
    api.saveResponses = [{ ...sendDraft, draftRevision: nextRevision }];
    renderAt(editorPath);

    await click(submitName);

    await findAnnounced(/envio bloqueado/i);
    const summary = screen.getByRole("region", { name: "Resumo do pedido" });
    expect(summary).toHaveTextContent(/Crédito disponível atual\s*R\$\s*9,00/i);
    expect(summary).toHaveTextContent(/Total do pedido\s*R\$\s*15,00/i);
    expect(summary).toHaveTextContent(/Excedente\s*:\s*R\$\s*6,00/i);
    expect(querySubmit()).toHaveAttribute("aria-disabled", "true");
    expect(queryEditor()).toBeInTheDocument();

    const user = userEvent.setup();
    await user.clear(screen.getByRole("spinbutton"));
    await user.paste("4");
    await user.tab();

    expect(
      await screen.findByText("Crédito disponível atual"),
    ).toBeInTheDocument();
    expect(screen.queryByText(/envio bloqueado/i)).not.toBeInTheDocument();
  });

  it("restores a persisted credit block after a reload", async () => {
    const api = handleOrder({
      snapshot: snapshot({
        outcome: {
          code: "order-credit-blocked",
          creditDecision: {
            kind: "customer-not-active",
            customerStatus: "BLOCKED",
          },
        },
      }),
    });
    renderAt(editorPath);

    expect(await findAnnounced(/envio bloqueado/i)).toHaveTextContent(
      /cliente[^.]{0,40}bloquead/i,
    );
    expect(querySubmit()).toHaveAttribute("aria-disabled", "true");
    expect(api.posts).toEqual([]);
  });

  it.each<[Violation, RegExp]>([
    [{ code: "empty", productId: null }, /sem itens|vazio|ao menos um/i],
    [{ code: "too-many-items", productId: null }, /limite|50|itens demais/i],
    [
      { code: "quantity-out-of-range", productId: soap.id },
      /quantidade[^.]*(permitid|inválid|limite|fora)/i,
    ],
    [
      { code: "product-unavailable", productId: soap.id },
      /(produto|Sample Soap)[^.]*(indisponível|inativo)/i,
    ],
  ])(
    "explains the item violation $code in Portuguese",
    async (violation, reason) => {
      const api = handleOrder();
      api.postAnswers = [
        refusal("order-items-invalid", { violations: [violation] }),
      ];
      renderAt(editorPath);

      await click(submitName);

      await findAnnounced(reason);
      expect(queryEditor()).toBeInTheDocument();
      expect(screen.queryByText(/SERVER|Server/)).not.toBeInTheDocument();
    },
  );
});

// The ERP refuses the order: the draft is persisted as editable again.
const refuseWith =
  (api: Api, reasons: Reason[]): Answer =>
  () => {
    api.snapshot = refused(reasons);

    return refusal("order-erp-refused", { reasons })();
  };

const refusedText = /O ERP recusou o pedido\./;

describe("ERP refusal reasons", () => {
  it("names the item of a quantity refusal and asks to adjust it", async () => {
    const api = handleOrder();
    api.postAnswers = [
      refuseWith(api, [{ code: "quantity", productId: soap.id }]),
    ];
    renderAt(editorPath);

    await click(submitName);

    const notice = await findAnnounced(refusedText);
    expect(notice).toHaveTextContent(
      "Motivo: a quantidade de Sample Soap não foi aceita pelo ERP.",
    );
    expect(notice).toHaveTextContent("Ajuste o item e envie de novo.");
    expect(queryEditor()).toBeInTheDocument();
    expect(await findSubmit()).toBeEnabled();
    expect(screen.queryByText(/SERVER|Server/)).not.toBeInTheDocument();
  });

  it.each<[string, Reason, string, string]>([
    [
      "customer",
      { code: "customer", productId: null },
      "Motivo: o cliente deste pedido não foi aceito pelo ERP.",
      "Ajuste o pedido e envie de novo.",
    ],
    [
      "product",
      { code: "product", productId: soap.id },
      "Motivo: o produto Sample Soap não foi aceito pelo ERP.",
      "Ajuste o item e envie de novo.",
    ],
    [
      "items",
      { code: "items", productId: null },
      "Motivo: os itens do pedido não foram aceitos pelo ERP.",
      "Ajuste o pedido e envie de novo.",
    ],
  ])("words the %s reason", async (_case, reason, text, closing) => {
    const api = handleOrder();
    api.postAnswers = [refuseWith(api, [reason])];
    renderAt(editorPath);

    await click(submitName);

    const notice = await findAnnounced(refusedText);
    expect(notice).toHaveTextContent(text);
    expect(notice).toHaveTextContent(closing);
  });

  it("adds no reason line for an other reason", async () => {
    const api = handleOrder();
    api.postAnswers = [refuseWith(api, [{ code: "other", productId: null }])];
    renderAt(editorPath);

    await click(submitName);

    const notice = await findAnnounced(refusedText);
    expect(notice).not.toHaveTextContent("Motivo:");
    expect(notice).toHaveTextContent("Ajuste o pedido e envie de novo.");
  });

  it("lists one reason per refusal reason", async () => {
    const api = handleOrder({
      draft: {
        ...buildDraft(
          firstDraft.id,
          [buildItem(soap, 3), buildItem(detergent, 1)],
          2400,
        ),
        draftRevision: loadedRevision,
      },
    });
    api.postAnswers = [
      refuseWith(api, [
        { code: "customer", productId: null },
        { code: "quantity", productId: soap.id },
        { code: "product", productId: detergent.id },
      ]),
    ];
    renderAt(editorPath);

    await click(submitName);

    const notice = await findAnnounced(refusedText);
    expect(notice).toHaveTextContent("o cliente deste pedido não foi aceito");
    expect(notice).toHaveTextContent("a quantidade de Sample Soap não foi");
    expect(notice).toHaveTextContent("o produto Sample Detergent não foi");
    expect(notice.textContent?.match(/Motivo:/g)).toHaveLength(3);
    expect(notice).toHaveTextContent("Ajuste o item e envie de novo.");
  });

  it.each<[string, string | null]>([
    ["no product", null],
    ["a product outside the draft", detergent.id],
  ])("says one of the items when the reason has %s", async (_case, id) => {
    const api = handleOrder();
    api.postAnswers = [refuseWith(api, [{ code: "quantity", productId: id }])];
    renderAt(editorPath);

    await click(submitName);

    const notice = await findAnnounced(refusedText);
    expect(notice).toHaveTextContent(
      "Motivo: a quantidade de um dos itens não foi aceita pelo ERP.",
    );
    expect(notice).toHaveTextContent("Ajuste o pedido e envie de novo.");
    expect(notice).not.toHaveTextContent("Ajuste o item");
  });

  it("keeps the refusal after a reload and clears it when the draft changes", async () => {
    const api = handleOrder({
      snapshot: refused([{ code: "quantity", productId: soap.id }]),
    });
    api.saveResponses = [{ ...sendDraft, draftRevision: nextRevision }];
    renderAt(editorPath);

    const notice = await findAnnounced(refusedText);
    expect(notice).toHaveTextContent("a quantidade de Sample Soap");
    expect(api.posts).toEqual([]);

    const user = userEvent.setup();
    await user.clear(screen.getByRole("spinbutton"));
    await user.paste("4");
    await user.tab();

    await screen.findByText("Alterações salvas");
    expect(screen.queryByText(refusedText)).not.toBeInTheDocument();
  });
});

describe("price review", () => {
  it("shows both prices and waits for confirmation when the total is equal", async () => {
    const api = handleOrder({ draft: beforePriceChange });
    api.postAnswers = [reprice(api), never];
    renderAt(editorPath);

    await click(submitName);

    const dialog = await findDialog();
    for (const text of [
      /Antes/,
      /Agora/,
      /Sample Soap/,
      /Sample Detergent/,
      /R\$\s*5,00/,
      /R\$\s*6,00/,
      /R\$\s*9,00/,
      /R\$\s*24,00/,
    ]) {
      expect(dialog).toHaveTextContent(text);
    }
    await settle();
    expect(api.posts).toEqual([{ draftRevision: loadedRevision }]);

    await click(confirmName);

    await waitFor(() => expect(api.posts).toHaveLength(2));
    expect(api.posts[1]).toEqual({
      draftRevision: nextRevision,
      priceConfirmationId: confirmationId,
    });
  });

  it("restores a pending review and returns to the draft without approving", async () => {
    const api = handleOrder({
      draft: afterPriceChange,
      snapshot: pendingReview,
    });
    renderAt(editorPath);
    await findDialog();

    await click(backName);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getAllByRole("spinbutton")).toHaveLength(2);
    expect(screen.getByRole("main")).toHaveTextContent(/R\$\s*6,00/);
    expect(api.posts).toEqual([]);

    cleanup();
    api.postAnswers = [never];
    renderAt(editorPath);

    await findDialog();
    expect(api.posts).toEqual([]);

    await click(confirmName);

    await waitFor(() =>
      expect(api.posts).toEqual([
        { draftRevision: nextRevision, priceConfirmationId: confirmationId },
      ]),
    );
  });

  it("presents the latest differences when the confirmation is stale", async () => {
    const latest = {
      ...priceChange,
      confirmationId: latestConfirmationId,
      items: [
        { productId: soap.id, oldUnitPriceCents: 600, newUnitPriceCents: 700 },
      ],
      totalCents: 2700,
    };
    const api = handleOrder({
      draft: afterPriceChange,
      snapshot: pendingReview,
    });
    api.postAnswers = [
      () => {
        api.snapshot = { ...pendingReview, priceChange: latest };

        return refusal("order-price-changed", { priceChange: latest })();
      },
      never,
    ];
    renderAt(editorPath);

    await click(confirmName);

    await waitFor(() =>
      expect(screen.getByRole("dialog")).toHaveTextContent(/R\$\s*27,00/),
    );
    expect(api.posts).toHaveLength(1);

    await click(confirmName);

    await waitFor(() => expect(api.posts).toHaveLength(2));
    expect(api.posts[1]).toEqual({
      draftRevision: nextRevision,
      priceConfirmationId: latestConfirmationId,
    });
  });

  it("asks for a new review when the confirmed draft has changed", async () => {
    const api = handleOrder({
      draft: afterPriceChange,
      snapshot: pendingReview,
    });
    api.postAnswers = [
      () => {
        api.draft = { ...sendDraft, draftRevision: "rev-changed" };
        api.snapshot = snapshot({ draftRevision: "rev-changed" });

        return refusal("order-draft-changed")();
      },
    ];
    renderAt(editorPath);

    await click(confirmName);

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    await waitFor(() => expect(queryEditor()).toHaveValue(3));
    expect(await findSubmit()).toBeEnabled();
    expect(api.posts).toHaveLength(1);
  });

  it("drops a review whose revision differs from the loaded draft", async () => {
    const api = handleOrder({
      draft: afterPriceChange,
      snapshot: { ...pendingReview, draftRevision: "rev-older" },
    });
    renderAt(editorPath);

    await waitFor(() => expect(api.statusReads).toBeGreaterThan(0));
    await settle();

    expect(
      screen.queryByRole("button", { name: confirmName }),
    ).not.toBeInTheDocument();
    expect(api.posts).toEqual([]);
  });
});

describe("recovery", () => {
  it("retries a pre-dispatch failure with an empty body", async () => {
    const api = handleOrder({ snapshot: retryable });
    api.postAnswers = [accept(api, sent)];
    renderAt(editorPath);
    await findAnnounced(errorText);
    expect(api.posts).toEqual([]);

    await click(retryName);

    await findAnnounced(erpNumber);
    expect(api.posts).toEqual([{}]);
  });

  it("consults an uncertain result and keeps it unresolved", async () => {
    const api = handleOrder({ snapshot: uncertain });
    api.postAnswers = [
      refusal("order-send-uncertain", {}, 503),
      accept(api, sent),
    ];
    renderAt(editorPath);
    await findAnnounced(uncertainText);
    expect(queryEditor()).not.toBeInTheDocument();

    await click(retryName);

    await waitFor(() => expect(api.posts).toEqual([{}]));
    await findAnnounced(uncertainText);

    await click(retryName);

    await findAnnounced(erpNumber);
    expect(api.posts).toEqual([{}, {}]);
  });

  it("offers recovery after the submission is unavailable", async () => {
    const api = handleOrder();
    api.postAnswers = [
      () => {
        api.snapshot = retryable;

        return refusal("order-send-unavailable", {}, 503)();
      },
    ];
    renderAt(editorPath);

    await click(submitName);

    await findAnnounced(errorText);
    expect(screen.getByRole("button", { name: retryName })).toBeEnabled();
    expect(api.posts).toHaveLength(1);
  });
});

// The chip is an exact, standalone text; messages around it are longer.
const chip = (name: string) => screen.getByText(name, { exact: true });
const queryChip = (name: string) => screen.queryByText(name, { exact: true });
const retryNote =
  "O pedido não foi criado no ERP. Tentar de novo usa a mesma chave de envio: não duplica.";

describe("status chip and retry guidance", () => {
  it("shows Enviado ao ERP with the number and final amount", async () => {
    handleOrder({ snapshot: sent });
    renderAt(editorPath);

    await findAnnounced(erpNumber);
    expect(chip("Pedido registrado com sucesso")).toBeInTheDocument();
    expect(queryChip("Erro de envio")).not.toBeInTheDocument();
    expect(screen.getByRole("main")).toHaveTextContent(/Total final/);
  });

  it("shows Enviando while the submission is in progress", async () => {
    handleOrder({ snapshot: sending });
    renderAt(editorPath);

    await findAnnounced(sendingText);
    expect(chip("Enviando ao ERP")).toBeInTheDocument();
    expect(queryChip("Pedido registrado com sucesso")).not.toBeInTheDocument();
  });

  it("shows Erro de envio and the note when the order was not created", async () => {
    handleOrder({ snapshot: retryable });
    renderAt(editorPath);

    await findAnnounced(errorText);
    expect(chip("Erro de envio")).toBeInTheDocument();
    expect(screen.getByText(retryNote)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: retryName })).toBeEnabled();
  });

  it("shows Erro de envio with the uncertain message and no note", async () => {
    handleOrder({ snapshot: uncertain });
    renderAt(editorPath);

    await findAnnounced(uncertainText);
    expect(chip("Erro de envio")).toBeInTheDocument();
    expect(screen.queryByText(retryNote)).not.toBeInTheDocument();
    expect(screen.queryByText(/não foi criado/i)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: retryName })).toBeEnabled();
  });

  it("shows no status chip on an editable draft", async () => {
    handleOrder();
    renderAt(editorPath);

    await findSubmit();
    for (const name of [
      "Rascunho",
      "Enviando ao ERP",
      "Pedido registrado com sucesso",
      "Erro de envio",
    ]) {
      expect(queryChip(name)).not.toBeInTheDocument();
    }
  });
});

describe("retry after an uncertain result", () => {
  it("can end in an ERP refusal on the editable draft", async () => {
    const api = handleOrder({ snapshot: uncertain });
    api.postAnswers = [
      refuseWith(api, [{ code: "quantity", productId: soap.id }]),
    ];
    renderAt(editorPath);

    await click(retryName);

    const notice = await findAnnounced(refusedText);
    expect(notice).toHaveTextContent("a quantidade de Sample Soap");
    expect(await findSubmit()).toBeEnabled();
    expect(queryChip("Erro de envio")).not.toBeInTheDocument();
    expect(api.posts).toEqual([{}]);
  });

  it("can end in a price review", async () => {
    const api = handleOrder({
      snapshot: uncertain,
      draft: beforePriceChange,
    });
    api.postAnswers = [reprice(api)];
    renderAt(editorPath);

    await click(retryName);

    expect(await findDialog()).toBeInTheDocument();
    expect(api.posts).toEqual([{}]);
  });

  it("can end in another error that offers the same recovery", async () => {
    const api = handleOrder({ snapshot: uncertain });
    api.postAnswers = [
      () => {
        api.snapshot = retryable;

        return refusal("order-send-unavailable", {}, 503)();
      },
    ];
    renderAt(editorPath);

    await click(retryName);

    expect(await screen.findByText(retryNote)).toBeInTheDocument();
    expect(chip("Erro de envio")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: retryName })).toBeEnabled();
  });
});

// The ERP amount, labelled as the final one.
const finalAmount = (amount: string) =>
  new RegExp(`(total|valor) final[^\\d$]{0,20}R\\$\\s*${amount}`, "i");

describe("final ERP amount", () => {
  it("shows it for an accepted submission that matches the review", async () => {
    const api = handleOrder();
    api.postAnswers = [accept(api, sent)];
    renderAt(editorPath);

    await click(submitName);

    await findAnnounced(erpNumber);
    const page = screen.getByRole("main");
    expect(page).toHaveTextContent(finalAmount("15,00"));
    expect(page).not.toHaveTextContent(/diverg|diferença/i);
    expect(api.posts).toHaveLength(1);
  });

  it("shows it again after reloading a sent order, without posting", async () => {
    const api = handleOrder({ snapshot: sent });
    renderAt(editorPath);
    await findAnnounced(erpNumber);

    cleanup();
    renderAt(editorPath);

    await findAnnounced(erpNumber);
    expect(screen.getByRole("main")).toHaveTextContent(finalAmount("15,00"));
    expect(queryEditor()).not.toBeInTheDocument();
    expect(api.posts).toEqual([]);
  });

  it("shows it when a consultation finds the order", async () => {
    const api = handleOrder({ snapshot: uncertain });
    api.postAnswers = [accept(api, sent)];
    renderAt(editorPath);

    await click(retryName);

    await findAnnounced(erpNumber);
    expect(screen.getByRole("main")).toHaveTextContent(finalAmount("15,00"));
    expect(api.posts).toEqual([{}]);
  });

  it.each([
    ["an equal", 1500, "15,00", /diferença:\s*R\$\s*0,00/i],
    ["a higher", 1650, "16,50", /diferença:\s*\+\s*R\$\s*1,50/i],
    ["a lower", 1350, "13,50", /diferença:\s*[-\u2212]\s*R\$\s*1,50/i],
  ])(
    "reports an ERP discrepancy with %s total",
    async (_case, erpTotalCents, total, difference) => {
      const api = handleOrder({
        snapshot: { ...sent, erpTotalCents, erpPriceDiffers: true },
      });
      renderAt(editorPath);

      await findAnnounced(erpNumber);
      const page = screen.getByRole("main");
      expect(page).toHaveTextContent(/diverg/i);
      expect(page).toHaveTextContent(/total revisado:\s*R\$\s*15,00/i);
      expect(page).toHaveTextContent(difference);
      expect(page).toHaveTextContent(finalAmount(total));
      expect(api.posts).toEqual([]);
    },
  );
});

describe("reading the submission state", () => {
  it("polls while sending and stops at the result", async () => {
    const api = handleOrder({ snapshot: sending });
    renderAt(editorPath);
    await findAnnounced(sendingText);

    api.snapshot = sent;

    await waitFor(
      () =>
        expect(screen.getByRole("main")).toHaveTextContent(
          new RegExp(`Número no ERP\\s*${erpOrderNumber}`),
        ),
      { timeout: 10_000 },
    );
    const reads = api.statusReads;
    await act(() => delay(3000));
    expect(api.statusReads).toBe(reads);
    expect(api.posts).toEqual([]);
  });

  it("reads the status after a browser timeout without a new submission", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const api = handleOrder();
    api.postAnswers = [
      () => {
        api.snapshot = sending;

        return never();
      },
    ];
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderAt(editorPath);

    await user.click(await findSubmit());
    await waitFor(() => expect(api.posts).toHaveLength(1));
    const reads = api.statusReads;
    // Longer than the default request timeout, shorter than the send timeout.
    await act(() => vi.advanceTimersByTimeAsync(15_000));
    expect(api.statusReads).toBe(reads);

    await act(() => vi.advanceTimersByTimeAsync(15_000));

    await waitFor(() => expect(api.statusReads).toBeGreaterThan(reads));
    await findAnnounced(sendingText);
    expect(api.posts).toHaveLength(1);
  });
});

describe("reload during a recovery from a send error", () => {
  const recovering: Snapshot = { ...uncertain, nextAction: "wait" };

  it.each<[string, Snapshot, () => void]>([
    [
      "the accepted order",
      sent,
      () => {
        expect(chip("Pedido registrado com sucesso")).toBeInTheDocument();
        expect(screen.getByRole("main")).toHaveTextContent(
          new RegExp(`Número no ERP\\s*${erpOrderNumber}`),
        );
        expect(queryRetry()).not.toBeInTheDocument();
      },
    ],
    [
      "the available retry",
      uncertain,
      () => {
        expect(chip("Erro de envio")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: retryName })).toBeEnabled();
      },
    ],
  ])(
    "follows the recovery until %s without posting",
    async (_case, outcome, expectOutcome) => {
      const api = handleOrder({ snapshot: recovering });
      renderAt(editorPath);
      await screen.findByRole("heading", { name: /^Pedido / });

      // Soft, so one run reports both the missing progress and the polling.
      expect.soft(queryChip("Consultando o ERP")).toBeInTheDocument();
      expect.soft(queryChip("Erro de envio")).not.toBeInTheDocument();
      expect.soft(queryRetry()).not.toBeInTheDocument();
      const initialReads = api.statusReads;
      await act(() => delay(2500));
      expect.soft(api.statusReads).toBeGreaterThan(initialReads);

      api.snapshot = outcome;

      await waitFor(
        () => {
          expect(queryChip("Enviando ao ERP")).not.toBeInTheDocument();
          expectOutcome();
        },
        { timeout: 5000 },
      );
      const finalReads = api.statusReads;
      await act(() => delay(2500));
      expect(api.statusReads).toBe(finalReads);
      expect(api.posts).toEqual([]);
    },
  );
});

describe("unconfirmed outcome", () => {
  it("offers only a consultation when the status cannot be read", async () => {
    const api = handleOrder();
    api.postAnswers = [
      () => {
        api.statusAnswer = () => problem(500);

        return HttpResponse.error();
      },
    ];
    renderAt(editorPath);

    await click(submitName);

    await waitFor(
      () => expect(screen.getByRole("main")).toHaveTextContent(uncertainText),
      { timeout: 10_000 },
    );
    expect(querySubmit()).not.toBeInTheDocument();
    expect(chip("Erro de envio")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Consultar situação" }),
    ).toBeEnabled();
    expect(api.posts).toHaveLength(1);
  });

  it("reads the draft again when recovery returns the order to it", async () => {
    const api = handleOrder({ snapshot: retryable });
    api.postAnswers = [accept(api, snapshot())];
    renderAt(editorPath);

    await click(retryName);

    expect(await findSubmit()).toBeEnabled();
    expect(queryEditor()).toHaveValue(3);
    expect(api.posts).toEqual([{}]);
  });
});

describe("lost access and session changes", () => {
  it.each([
    [404, unavailableDraft],
    [403, /acesso mudou|indisponível/i],
  ])(
    "closes the editor when the submission answers %s",
    async (status, reason) => {
      const api = handleOrder();
      api.postAnswers = [() => problem(status)];
      renderAt(editorPath);

      await click(submitName);

      expect(await screen.findByText(reason)).toBeInTheDocument();
      expect(queryEditor()).not.toBeInTheDocument();
      expect(querySubmit()).not.toBeInTheDocument();
    },
  );

  it("stops polling and clears the state after access loss", async () => {
    const api = handleOrder({ snapshot: sending });
    renderAt(editorPath);
    await findAnnounced(sendingText);

    api.statusAnswer = () => problem(404);

    await waitFor(
      () => expect(screen.getByText(unavailableDraft)).toBeInTheDocument(),
      { timeout: 10_000 },
    );
    const reads = api.statusReads;
    await act(() => delay(3000));
    expect(api.statusReads).toBe(reads);
    expect(screen.queryByText(sendingText)).not.toBeInTheDocument();
    expect(queryRetry()).not.toBeInTheDocument();
  });

  it("does not show a previous session's ERP number", async () => {
    const queryClient = createQueryClient();
    const api = handleOrder({ snapshot: sent });
    renderAt(editorPath, queryClient);
    await findAnnounced(erpNumber);

    cleanup();
    handleIdentity(() =>
      HttpResponse.json({
        ...buildUser("SELLER"),
        id: "90000000-0000-4000-8000-000000000009",
      }),
    );
    api.statusAnswer = () => problem(404);
    renderAt(editorPath, queryClient);

    expect(screen.queryByText(erpNumber)).not.toBeInTheDocument();
    expect(await screen.findByText(unavailableDraft)).toBeInTheDocument();
    expect(screen.queryByText(erpNumber)).not.toBeInTheDocument();
    expect(queryRetry()).not.toBeInTheDocument();
  });
});

const rateLimitedText = /Muitas tentativas em pouco tempo/;
const verificationText = /concluir a verificação/;
const consultName = "Consultar situação";
const unreadable = { timeout: 10_000 };

describe("rate-limited submission", () => {
  it("explains a rate-limited send and keeps the draft and the send action", async () => {
    const api = handleOrder();
    api.postAnswers = [refusal("order-send-rate-limited", {}, 429)];
    renderAt(editorPath);

    await click(submitName);

    const notice = await findAnnounced(rateLimitedText);
    expect(notice).toHaveTextContent(errorText);
    expect(screen.queryByText(verificationText)).not.toBeInTheDocument();
    expect(await findSubmit()).toBeEnabled();
    expect(queryEditor()).toBeInTheDocument();
    expect(api.posts).toHaveLength(1);
  });
});

describe("failed recovery", () => {
  it.each<[string, Answer, RegExp]>([
    [
      "a rate limit",
      refusal("order-send-rate-limited", {}, 429),
      rateLimitedText,
    ],
    [
      "a server error",
      () => problem(500),
      /O servidor não conseguiu responder/,
    ],
  ])(
    "explains a recovery that fails with %s",
    async (_name, answer, reason) => {
      const api = handleOrder({ snapshot: retryable });
      api.postAnswers = [answer];
      renderAt(editorPath);
      await findAnnounced(errorText);

      await click(retryName);

      const notice = await findAnnounced(/concluir a nova tentativa/);
      expect(notice).toHaveTextContent(reason);
      expect(screen.getByRole("button", { name: retryName })).toBeEnabled();
      expect(api.posts).toEqual([{}]);
    },
  );
});

describe("status that contradicts progress", () => {
  it("shows a send error for an in-progress order whose recovery is available", async () => {
    handleOrder({ snapshot: { ...sending, nextAction: "retry-send" } });
    renderAt(editorPath);

    await findAnnounced(errorText);
    expect(chip("Erro de envio")).toBeInTheDocument();
    expect(queryChip("Enviando ao ERP")).not.toBeInTheDocument();
    expect(screen.queryByText(sendingText)).not.toBeInTheDocument();
    expect(screen.getByText(retryNote)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: retryName })).toBeEnabled();
  });

  it("shows Enviando while a send from the draft is in progress", async () => {
    const api = handleOrder();
    api.postAnswers = [never];
    renderAt(editorPath);

    await click(submitName);

    await findAnnounced(sendingText);
    expect(chip("Enviando ao ERP")).toBeInTheDocument();
  });
});

describe("unreadable details", () => {
  it("asks for a consultation when the changed prices cannot be read", async () => {
    const api = handleOrder({ draft: beforePriceChange });
    api.postAnswers = [
      () => {
        api.draft = afterPriceChange;
        api.snapshot = pendingReview;
        api.statusAnswer = () => problem(500);

        return refusal("order-price-changed", { priceChange })();
      },
      never,
    ];
    renderAt(editorPath);

    await click(submitName);

    await waitFor(
      () =>
        expect(screen.getByRole("main")).toHaveTextContent(
          "Os preços mudaram no ERP. Consulte a situação para revisar os novos preços.",
        ),
      unreadable,
    );
    expect(querySubmit()).toHaveAttribute("aria-disabled", "true");
    api.statusAnswer = null;

    await click(consultName);

    await findDialog();
    expect(api.posts).toHaveLength(1);
  });

  it("offers a consultation when the status of a sent order cannot be read", async () => {
    const api = handleOrder({ snapshot: sent });
    api.statusAnswer = () => problem(500);
    renderAt(editorPath);

    await waitFor(
      () =>
        expect(screen.getByRole("main")).toHaveTextContent(
          "Não foi possível consultar a situação do pedido.",
        ),
      unreadable,
    );
    api.statusAnswer = null;

    await click(consultName);

    await findAnnounced(erpNumber);
    expect(api.posts).toEqual([]);
  });
});

describe("repeated refusal reasons", () => {
  it("shows a reason text once when several reasons produce it", async () => {
    const api = handleOrder();
    api.postAnswers = [
      refuseWith(api, [
        { code: "product", productId: "00000000-0000-4000-8000-0000000000a1" },
        { code: "product", productId: "00000000-0000-4000-8000-0000000000a2" },
      ]),
    ];
    renderAt(editorPath);

    await click(submitName);

    const notice = await findAnnounced(refusedText);
    expect(notice.textContent?.match(/Motivo:/g)).toHaveLength(1);
    expect(notice).toHaveTextContent(
      "Motivo: o produto um dos itens não foi aceito pelo ERP.",
    );
  });
});

describe("submission screen", () => {
  it("takes the screen from the editor on the first send until it is answered", async () => {
    const api = handleOrder();
    api.postAnswers = [never];
    renderAt(editorPath);

    await click(submitName);

    await findAnnounced(sendingText);
    await findAnnounced(/Aguardando a confirmação do ERP\./);
    expect(
      screen.getByRole("heading", { level: 1, name: /^Pedido 10000000$/ }),
    ).toBeInTheDocument();
    expect(screen.getByText("Envio ao ERP")).toBeInTheDocument();
    expect(queryEditor()).not.toBeInTheDocument();
    expect(screen.queryByText("Resumo do pedido")).not.toBeInTheDocument();
    // No second request can be sent from the screen.
    expect(querySubmit()).not.toBeInTheDocument();
    await settle();
    expect(api.posts).toHaveLength(1);
  });

  it("replaces the editor and its send action while the first send is in progress", async () => {
    const api = handleOrder();
    api.postAnswers = [never];
    renderAt(editorPath);

    await click(submitName);

    await findAnnounced(sendingText);
    expect(screen.queryByRole("button", { name: submitName })).toBeNull();
    expect(screen.queryByRole("button", { name: "Enviando…" })).toBeNull();
    expect(screen.queryByRole("spinbutton")).toBeNull();
  });

  it.each([
    ["a send that can be tried again", retryable, "Envio não concluído"],
    [
      "a send whose result must be consulted",
      uncertain,
      "Resultado ainda não confirmado",
    ],
  ])("titles %s", async (_case, state, expected) => {
    handleOrder({ snapshot: state });
    renderAt(editorPath);

    await findAnnounced(new RegExp(expected));

    expect(screen.getByText(expected, { exact: true })).toBeInTheDocument();
    const note =
      "O pedido pode ou não ter sido criado no ERP. Consulte a situação antes de tentar de novo.";

    if (state === uncertain) {
      expect(screen.getByText(note)).toBeInTheDocument();
      expect(screen.queryByText("Envio não concluído")).not.toBeInTheDocument();
    } else {
      expect(screen.queryByText(note)).not.toBeInTheDocument();
      expect(
        screen.queryByText("Resultado ainda não confirmado"),
      ).not.toBeInTheDocument();
    }
  });

  it("goes back to the previous screen of the portal", async () => {
    handleOrder({ snapshot: sent });
    const router = renderAt("/pedidos/novo");
    await screen.findByText(/Escolha um cliente/);
    await act(() => router.navigate(editorPath));
    await findAnnounced(erpNumber);

    await click("Voltar");

    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/pedidos/novo"),
    );
  });

  it("opens /clientes when the screen was opened from a typed address", async () => {
    handleOrder({ snapshot: sent });
    server.use(
      http.get(apiUrl("api/v1/customers"), () =>
        HttpResponse.json({ customers: [] }),
      ),
    );
    const router = renderAt(editorPath);
    await findAnnounced(erpNumber);

    await click("Voltar");

    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/clientes"),
    );
  });
});

// S3-07 D7: only finance resends an order it approved.
describe("order approved by finance", () => {
  const financeText =
    /Pedido aprovado pelo financeiro\. O financeiro vai tentar o envio de novo\./;
  const approvedRetryable = snapshot({ ...retryable, financeApproved: true });
  const approvedUncertain = snapshot({ ...uncertain, financeApproved: true });

  it("says finance resends and offers no retry after a send error", async () => {
    handleOrder({ snapshot: approvedRetryable });
    renderAt(editorPath);

    await findAnnounced(financeText);
    expect(chip("Erro de envio")).toBeInTheDocument();
    expect(queryRetry()).not.toBeInTheDocument();
    expect(screen.queryByText(retryNote)).not.toBeInTheDocument();
  });

  it("says finance resends and offers no retry after an uncertain result", async () => {
    handleOrder({ snapshot: approvedUncertain });
    renderAt(editorPath);

    await findAnnounced(financeText);
    expect(queryRetry()).not.toBeInTheDocument();
  });

  it("reads the send status again when an outdated screen retries", async () => {
    const api = handleOrder({ snapshot: retryable });
    api.postAnswers = [
      () => {
        api.snapshot = approvedRetryable;

        return refusal("order-finance-resend")();
      },
    ];
    renderAt(editorPath);
    await findAnnounced(errorText);
    const readsBefore = api.statusReads;

    await click(retryName);

    await findAnnounced(financeText);
    expect(api.posts).toEqual([{}]);
    expect(api.statusReads).toBeGreaterThan(readsBefore);
    expect(queryRetry()).not.toBeInTheDocument();
  });

  it("keeps the retry when finance did not approve the order", async () => {
    handleOrder({
      snapshot: snapshot({ ...retryable, financeApproved: false }),
    });
    renderAt(editorPath);

    await findAnnounced(errorText);
    expect(screen.getByRole("button", { name: retryName })).toBeEnabled();
    expect(screen.queryByText(financeText)).not.toBeInTheDocument();
  });

  it("reads a send status without the finance indication as not approved", async () => {
    // The shared fixtures carry no `financeApproved` field.
    expect("financeApproved" in retryable).toBe(false);
    handleOrder({ snapshot: retryable });
    renderAt(editorPath);

    await findAnnounced(errorText);
    expect(screen.getByRole("button", { name: retryName })).toBeEnabled();
    expect(screen.queryByText(financeText)).not.toBeInTheDocument();
  });
});
