import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";

import {
  allowed,
  creditDraft,
  insufficient,
} from "@/features/orders/__tests__/credit-fixtures";
import {
  customerId,
  firstDraft,
  portfolio,
  summarize,
} from "@/features/orders/__tests__/fixtures";
import {
  problemBody,
  sent,
  snapshot,
} from "@/features/orders/__tests__/send-fixtures";
import type { CreditBlock } from "@/features/orders/__tests__/send-fixtures";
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

const submitName = /enviar ao erp/i;
const releaseText = /Crédito liberado/;
const blockedText = /envio bloqueado/i;
const sendingText = /Enviando ao ERP/;

const amountBlock: CreditBlock = {
  kind: "insufficient-credit",
  totalCents: 1500,
  availableCreditCents: 900,
  excessCents: 600,
};

// A server answer to one submission; `gate` holds it until released.
type SendAnswer = () => Response | Promise<Response>;
const blocked =
  (creditDecision: object): SendAnswer =>
  () =>
    HttpResponse.json(problemBody("order-credit-blocked", { creditDecision }), {
      status: 409,
    });

function gated(answer: SendAnswer) {
  let release = () => {};
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const respond: SendAnswer = async () => {
    await gate;
    return answer();
  };

  return { respond, release: () => release() };
}

function handleDraft(initial = creditDraft(3, 2000, allowed)) {
  const api = {
    current: initial,
    saveResponses: [] as ReturnType<typeof creditDraft>[],
    saveGate: Promise.resolve(),
    posts: [] as unknown[],
    sendAnswers: [] as SendAnswer[],
  };

  server.use(
    http.get(apiUrl("api/v1/sync/status"), () => problem(500)),
    http.get(apiUrl("api/v1/orders"), () =>
      portfolio.customerIds.includes(customerId)
        ? HttpResponse.json({ orders: [summarize(initial)] })
        : problem(404),
    ),
    http.get(draftUrl, () => HttpResponse.json(api.current)),
    http.get(`${draftUrl}/send`, () => HttpResponse.json(snapshot())),
    http.post(`${draftUrl}/send`, async ({ request }) => {
      api.posts.push(await request.json());

      return api.sendAnswers.shift()?.() ?? problem(500);
    }),
    http.put(`${draftUrl}/items`, async () => {
      await api.saveGate;
      const next = api.saveResponses.shift();

      if (!next) {
        return problem(500);
      }

      api.current = next;

      return HttpResponse.json(next);
    }),
  );

  return api;
}

const querySubmit = () => screen.queryByRole("button", { name: submitName });
const findSubmit = () => screen.findByRole("button", { name: submitName });

async function send() {
  await userEvent.setup().click(await findSubmit());
}

async function saveQuantity(value: string) {
  const user = userEvent.setup();
  const input = await screen.findByRole("spinbutton", { name: /Sample Soap/ });

  await user.clear(input);
  await user.paste(value);
  await user.tab();
}

// The live region carrying a result.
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

beforeEach(() => {
  handleIdentity(() => HttpResponse.json(buildUser("SELLER")));
});

describe("send action", () => {
  it.each(["SELLER", "MANAGER"] as const)(
    "offers it to a %s for a released draft without submitting yet",
    async (role) => {
      handleIdentity(() => HttpResponse.json(buildUser(role)));
      const api = handleDraft();
      renderAt(editorPath);

      expect(await findSubmit()).toBeEnabled();
      expect(screen.getByText(releaseText)).toBeInTheDocument();
      expect(api.posts).toEqual([]);
    },
  );

  it.each([
    ["amount", insufficient(300)],
    ["status", { kind: "customer-not-active", customerStatus: "BLOCKED" }],
  ] as const)(
    "is unavailable for a saved %s block",
    async (_case, decision) => {
      handleDraft(creditDraft(3, 1200, decision));
      renderAt(editorPath);

      await screen.findByText(/pedido bloqueado/i);
      expect(querySubmit()).toHaveAttribute("aria-disabled", "true");
    },
  );

  it("is unavailable for a draft without items", async () => {
    const api = handleDraft();
    api.saveResponses = [creditDraft(0, 2000, allowed)];
    api.saveResponses[0]!.items = [];
    renderAt(editorPath);
    await findSubmit();

    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: /remover/i }));

    await screen.findByText("Nenhum item no pedido.");
    await screen.findByText("Alterações salvas");
    expect(screen.getByText(releaseText)).toBeInTheDocument();
    expect(querySubmit()).toHaveAttribute("aria-disabled", "true");

    cleanup();
    renderAt(editorPath);

    await screen.findByText("Nenhum item no pedido.");
    expect(querySubmit()).toHaveAttribute("aria-disabled", "true");
  });

  it("is unavailable while a save is pending or failed", async () => {
    const api = handleDraft();
    let release = () => {};
    api.saveGate = new Promise((resolve) => {
      release = resolve;
    });
    renderAt(editorPath);
    await findSubmit();

    await saveQuantity("4");

    await waitFor(() =>
      expect(querySubmit()).toHaveAttribute("aria-disabled", "true"),
    );
    release();
    await screen.findByText("Não foi possível salvar as alterações.");
    expect(querySubmit()).toHaveAttribute("aria-disabled", "true");
  });
});

describe("current ERP credit block", () => {
  it("shows the available limit, total and excess of an amount block", async () => {
    const api = handleDraft();
    api.sendAnswers = [blocked(amountBlock)];
    renderAt(editorPath);

    await send();

    await findAnnounced(blockedText);
    const summary = screen.getByRole("region", { name: "Resumo do pedido" });
    expect(summary).toHaveTextContent(/Crédito disponível atual\s*R\$\s*9,00/i);
    expect(summary).toHaveTextContent(/Total do pedido\s*R\$\s*15,00/i);
    expect(summary).toHaveTextContent(/Excedente\s*:\s*R\$\s*6,00/i);
    expect(querySubmit()).toHaveAttribute("aria-disabled", "true");
    expect(screen.queryByText(releaseText)).not.toBeInTheDocument();
  });

  it.each([
    ["BLOCKED", /cliente[^.]{0,40}bloquead/i],
    ["INACTIVE", /cliente[^.]{0,40}inativ/i],
    ["PROSPECT", /cliente[^.]{0,40}prospec/i],
  ])(
    "shows the current %s status as the reason",
    async (customerStatus, reason) => {
      const api = handleDraft();
      api.sendAnswers = [
        blocked({ kind: "customer-not-active", customerStatus }),
      ];
      renderAt(editorPath);

      await send();

      expect(await findAnnounced(blockedText)).toHaveTextContent(reason);
      expect(querySubmit()).toHaveAttribute("aria-disabled", "true");
      expect(screen.queryByText(releaseText)).not.toBeInTheDocument();
    },
  );

  it.each([
    [409, /não é mais um rascunho/i],
    [404, /rascunho está indisponível/i],
  ])("explains a submission refused with %s", async (status, reason) => {
    const api = handleDraft();
    api.sendAnswers = [
      () =>
        status === 409
          ? HttpResponse.json(problemBody("order-not-editable"), { status })
          : problem(status),
    ];
    // The status read finds nothing to show for a refused order.
    renderAt(editorPath);
    await findSubmit();
    server.use(
      http.get(`${draftUrl}/send`, () =>
        status === 409
          ? HttpResponse.json(
              snapshot({ status: "REJECTED", draftRevision: null }),
            )
          : problem(status),
      ),
    );

    await send();

    expect(await screen.findByText(reason)).toBeInTheDocument();
    expect(screen.queryByText(String(sent.erpOrderNumber))).toBeNull();
    expect(screen.queryByRole("spinbutton")).not.toBeInTheDocument();
  });
});

describe("synchronized available credit during an ERP block", () => {
  const term = () => screen.queryByText("Crédito disponível atual");

  it("uses the ERP amount during a block and restores available credit when the draft changes", async () => {
    const api = handleDraft();
    api.sendAnswers = [blocked(amountBlock)];
    api.saveResponses = [creditDraft(4, 2000, allowed)];
    renderAt(editorPath);
    await findSubmit();
    expect(term()).toBeInTheDocument();

    await send();
    await findAnnounced(blockedText);

    expect(term()?.nextElementSibling).toHaveTextContent(/R\$\s*9,00/);
    expect(screen.getByText("Total do pedido")).toBeInTheDocument();

    await saveQuantity("4");

    await waitFor(() =>
      expect(term()?.nextElementSibling).toHaveTextContent(/R\$\s*20,00/),
    );
  });

  it("stays during a status block, which gives no amounts", async () => {
    const api = handleDraft();
    api.sendAnswers = [
      blocked({ kind: "customer-not-active", customerStatus: "BLOCKED" }),
    ];
    renderAt(editorPath);

    await send();
    await findAnnounced(blockedText);

    expect(term()).toBeInTheDocument();
  });
});

describe("result of a changed draft", () => {
  it("drops a block as soon as the draft changes", async () => {
    const api = handleDraft();
    api.sendAnswers = [blocked(amountBlock)];
    api.saveResponses = [creditDraft(4, 2000, allowed)];
    let release = () => {};
    api.saveGate = new Promise((resolve) => {
      release = resolve;
    });
    renderAt(editorPath);
    await send();
    await findAnnounced(blockedText);

    await saveQuantity("4");

    await waitFor(() =>
      expect(screen.queryByText(blockedText)).not.toBeInTheDocument(),
    );
    release();
    expect(await findSubmit()).toBeEnabled();
    expect(screen.queryByText(blockedText)).not.toBeInTheDocument();
  });

  it("does not submit twice while a submission is running", async () => {
    const api = handleDraft();
    const submission = gated(blocked(amountBlock));
    api.sendAnswers = [submission.respond];
    renderAt(editorPath);
    const user = userEvent.setup();

    await user.dblClick(await findSubmit());

    await findAnnounced(sendingText);
    const button = querySubmit();
    if (button) {
      expect(button).toBeDisabled();
    }
    submission.release();
    await findAnnounced(blockedText);
    expect(api.posts).toHaveLength(1);
  });

  it("does not keep a result after leaving the draft", async () => {
    const api = handleDraft();
    api.sendAnswers = [blocked(amountBlock)];
    const router = renderAt(editorPath);
    await send();
    await findAnnounced(blockedText);

    await router.navigate(entryPath);
    await waitFor(() =>
      expect(screen.queryByRole("spinbutton")).not.toBeInTheDocument(),
    );
    await router.navigate(editorPath);

    expect(await findSubmit()).toBeEnabled();
    expect(screen.queryByText(blockedText)).not.toBeInTheDocument();
  });
});

describe("reasons the send action is unavailable", () => {
  const sendOrNothing = async (api: { posts: unknown[] }) => {
    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: submitName }));
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(api.posts).toEqual([]);
  };

  it("asks to wait while a change is being saved", async () => {
    const api = handleDraft();
    api.saveGate = new Promise(() => {});
    renderAt(editorPath);
    await findSubmit();

    await saveQuantity("4");

    expect(
      await screen.findByText("Aguarde o salvamento das alterações."),
    ).toBeInTheDocument();
    expect(querySubmit()).toHaveAttribute("aria-disabled", "true");
    await sendOrNothing(api);
  });

  it("asks to save the pending changes after a failed save", async () => {
    const api = handleDraft();
    renderAt(editorPath);
    await findSubmit();

    await saveQuantity("4");

    expect(
      await screen.findByText("Salve as alterações pendentes antes de enviar."),
    ).toBeInTheDocument();
    expect(querySubmit()).toHaveAttribute("aria-disabled", "true");
    await sendOrNothing(api);
  });

  it("asks for at least one product on a draft without items", async () => {
    const empty = creditDraft(0, 2000, allowed);
    empty.items = [];
    const api = handleDraft(empty);
    renderAt(editorPath);
    await findSubmit();

    expect(
      await screen.findByText("Inclua ao menos um produto para enviar."),
    ).toBeInTheDocument();
    expect(querySubmit()).toHaveAttribute("aria-disabled", "true");
    await sendOrNothing(api);
  });

  it.each([
    ["amount", insufficient(300)],
    ["status", { kind: "customer-not-active", customerStatus: "BLOCKED" }],
  ] as const)(
    "explains that a saved %s block prevents sending",
    async (_case, decision) => {
      const api = handleDraft(creditDraft(3, 1200, decision));
      renderAt(editorPath);
      await findSubmit();

      expect(
        await screen.findByText(
          "O crédito ou a situação do cliente impede o envio.",
        ),
      ).toBeInTheDocument();
      expect(querySubmit()).toHaveAttribute("aria-disabled", "true");
      await sendOrNothing(api);
    },
  );

  it("asks to consult the send status when the result is uncertain", async () => {
    const api = handleDraft();
    server.use(
      http.get(`${draftUrl}/send`, () =>
        HttpResponse.json(
          snapshot({ outcome: { code: "order-send-uncertain" } }),
        ),
      ),
    );
    renderAt(editorPath);
    await findSubmit();

    expect(
      await screen.findByText("Consulte a situação do envio antes de enviar."),
    ).toBeInTheDocument();
    expect(querySubmit()).toHaveAttribute("aria-disabled", "true");
    await sendOrNothing(api);
  });

  it("shows the reason and the ERP amounts of a block found when sending", async () => {
    const api = handleDraft();
    api.sendAnswers = [blocked(amountBlock)];
    renderAt(editorPath);

    await send();

    expect(
      await screen.findByText(
        "Envio bloqueado: o total excede o limite disponível.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Crédito disponível atual").nextElementSibling,
    ).toHaveTextContent(/R\$\s*9,00/);
    expect(
      await screen.findByText(
        "O crédito ou a situação do cliente impede o envio.",
      ),
    ).toBeInTheDocument();
    expect(querySubmit()).toHaveAttribute("aria-disabled", "true");
    await sendOrNothing({ posts: api.posts.slice(1) });
    expect(api.posts).toHaveLength(1);
  });

  it("shows the status reason found when sending and keeps the action unavailable", async () => {
    const api = handleDraft();
    api.sendAnswers = [
      blocked({ kind: "customer-not-active", customerStatus: "INACTIVE" }),
    ];
    renderAt(editorPath);

    await send();

    expect(
      await screen.findByText("Envio bloqueado: cliente inativo."),
    ).toBeInTheDocument();
    expect(querySubmit()).toHaveAttribute("aria-disabled", "true");
    expect(
      screen.getByText("O crédito ou a situação do cliente impede o envio."),
    ).toBeInTheDocument();
    await sendOrNothing({ posts: api.posts.slice(1) });
    expect(api.posts).toHaveLength(1);
  });

  it("always shows the send action with the note about checking again", async () => {
    handleDraft();
    renderAt(editorPath);

    await findSubmit();

    expect(
      screen.getByText(
        "O crédito será conferido novamente no momento do envio.",
      ),
    ).toBeInTheDocument();
  });
});
