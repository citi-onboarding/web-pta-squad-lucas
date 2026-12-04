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
const confirmedText =
  /Crédito confirmado no ERP\. O envio do pedido ainda não está disponível\./;
const blockedText = /envio bloqueado/i;
const unavailableText = /não foi possível conferir o crédito no erp/i;
const sentClaim = /pedido (foi )?enviado|enviado com sucesso/i;

const amountBlock = {
  kind: "insufficient-credit",
  totalCents: 1500,
  availableCreditCents: 900,
  excessCents: 600,
};

// A server answer to one credit check; `gate` holds it until released.
type CheckAnswer = () => Response | Promise<Response>;
const answer =
  (body: object): CheckAnswer =>
  () =>
    HttpResponse.json(body);

function gated(body: object) {
  let release = () => {};
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const respond: CheckAnswer = async () => {
    await gate;
    return HttpResponse.json(body);
  };

  return { respond, release: () => release() };
}

function handleDraft(initial = creditDraft(3, 2000, allowed)) {
  const api = {
    current: initial,
    saveResponses: [] as ReturnType<typeof creditDraft>[],
    saveGate: Promise.resolve(),
    checks: [] as (string | null)[],
    checkAnswers: [] as CheckAnswer[],
  };

  server.use(
    http.get(apiUrl("api/v1/sync/status"), () => problem(500)),
    http.get(apiUrl("api/v1/orders"), () =>
      portfolio.customerIds.includes(customerId)
        ? HttpResponse.json({ orders: [summarize(initial)] })
        : problem(404),
    ),
    http.get(draftUrl, () => HttpResponse.json(api.current)),
    http.get(`${draftUrl}/credit-check`, ({ request }) => {
      api.checks.push(new URL(request.url).searchParams.get("source"));

      return api.checkAnswers.shift()?.() ?? problem(500);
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

function expectNoResult() {
  expect(screen.queryByText(confirmedText)).not.toBeInTheDocument();
  expect(screen.queryByText(blockedText)).not.toBeInTheDocument();
  expect(screen.queryByText(unavailableText)).not.toBeInTheDocument();
}

beforeEach(() => {
  handleIdentity(() => HttpResponse.json(buildUser("SELLER")));
});

describe("send action", () => {
  it.each(["SELLER", "MANAGER"] as const)(
    "offers it to a %s for a released draft without checking the ERP yet",
    async (role) => {
      handleIdentity(() => HttpResponse.json(buildUser(role)));
      const api = handleDraft();
      renderAt(editorPath);

      expect(await findSubmit()).toBeEnabled();
      expect(screen.getByText(releaseText)).toBeInTheDocument();
      expect(api.checks).toEqual([]);
    },
  );

  it.each([
    ["amount", insufficient(300)],
    ["status", { kind: "customer-not-active", customerStatus: "BLOCKED" }],
  ] as const)("is absent for a saved %s block", async (_case, decision) => {
    handleDraft(creditDraft(3, 1200, decision));
    renderAt(editorPath);

    await screen.findByText(/pedido bloqueado/i);
    expect(querySubmit()).not.toBeInTheDocument();
  });

  it("is absent for a draft without items", async () => {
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
    expect(querySubmit()).not.toBeInTheDocument();

    cleanup();
    renderAt(editorPath);

    await screen.findByText("Nenhum item no pedido.");
    expect(querySubmit()).not.toBeInTheDocument();
  });

  it("is absent while a save is pending or failed", async () => {
    const api = handleDraft();
    let release = () => {};
    api.saveGate = new Promise((resolve) => {
      release = resolve;
    });
    renderAt(editorPath);
    await findSubmit();

    await saveQuantity("4");

    await waitFor(() => expect(querySubmit()).not.toBeInTheDocument());
    release();
    await screen.findByText("Não foi possível salvar as alterações.");
    expect(querySubmit()).not.toBeInTheDocument();
  });
});

describe("current ERP credit check", () => {
  it("confirms the credit without claiming that the order was sent", async () => {
    const api = handleDraft();
    api.checkAnswers = [answer({ kind: "allowed" })];
    renderAt(editorPath);

    await send();

    await findAnnounced(confirmedText);
    expect(api.checks).toEqual(["erp"]);
    expect(screen.queryByText(sentClaim)).not.toBeInTheDocument();
    expect(screen.queryByText(blockedText)).not.toBeInTheDocument();
  });

  it("shows the available limit, total and excess of an amount block", async () => {
    const api = handleDraft();
    api.checkAnswers = [answer(amountBlock)];
    renderAt(editorPath);

    await send();

    const result = await findAnnounced(blockedText);
    expect(result).toHaveTextContent(
      /(limite|crédito) disponível\D{0,40}R\$\s*9,00/i,
    );
    expect(result).toHaveTextContent(/total\D{0,40}R\$\s*15,00/i);
    expect(result).toHaveTextContent(/excedente\D{0,40}R\$\s*6,00/i);
    expect(querySubmit()).not.toBeInTheDocument();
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
      api.checkAnswers = [
        answer({ kind: "customer-not-active", customerStatus }),
      ];
      renderAt(editorPath);

      await send();

      expect(await findAnnounced(blockedText)).toHaveTextContent(reason);
      expect(querySubmit()).not.toBeInTheDocument();
      expect(screen.queryByText(releaseText)).not.toBeInTheDocument();
    },
  );

  it.each<[string, CheckAnswer]>([
    ["answers unavailable", answer({ kind: "unavailable" })],
    ["fails", () => problem(503)],
    ["cannot be reached", () => HttpResponse.error()],
    ["is malformed", answer({ kind: "approved" })],
    ["lacks the amounts", answer(insufficient(600))],
  ])(
    "does not confirm and allows another attempt when the check %s",
    async (_case, first) => {
      const api = handleDraft();
      api.checkAnswers = [first, answer({ kind: "allowed" })];
      renderAt(editorPath);

      await send();

      await findAnnounced(unavailableText);
      expect(screen.queryByText(confirmedText)).not.toBeInTheDocument();

      await userEvent
        .setup()
        .click(screen.getByRole("button", { name: "Tentar novamente" }));

      await findAnnounced(confirmedText);
      expect(screen.queryByText(unavailableText)).not.toBeInTheDocument();
      expect(api.checks).toEqual(["erp", "erp"]);
    },
  );

  it.each([
    [409, /não é mais um rascunho/i],
    [404, /rascunho está indisponível/i],
  ])("explains a check refused with %s", async (status, reason) => {
    const api = handleDraft();
    api.checkAnswers = [
      () =>
        HttpResponse.json(
          status === 409
            ? { status, type: "urn:distrilux:problem:order-not-editable" }
            : { status },
          { status },
        ),
    ];
    renderAt(editorPath);

    await send();

    expect(await screen.findByText(reason)).toBeInTheDocument();
    expect(screen.queryByText(confirmedText)).not.toBeInTheDocument();
  });

  it("makes a single check on repeated activation", async () => {
    const api = handleDraft();
    const check = gated({ kind: "allowed" });
    api.checkAnswers = [check.respond];
    renderAt(editorPath);
    const user = userEvent.setup();

    await user.dblClick(await findSubmit());

    await findAnnounced(/conferindo/i);
    const button = querySubmit();
    if (button) {
      expect(button).toBeDisabled();
    }
    check.release();
    await findAnnounced(confirmedText);
    expect(api.checks).toEqual(["erp"]);
  });
});

describe("synchronized available credit during an ERP block", () => {
  const term = () => screen.queryByText("Crédito disponível");

  it("is hidden by an amount block and returns when the draft changes", async () => {
    const api = handleDraft();
    api.checkAnswers = [answer(amountBlock)];
    api.saveResponses = [creditDraft(4, 2000, allowed)];
    renderAt(editorPath);
    await findSubmit();
    expect(term()).toBeInTheDocument();

    await send();
    await findAnnounced(blockedText);

    expect(term()).not.toBeInTheDocument();
    expect(screen.getByText("Total do pedido")).toBeInTheDocument();

    await saveQuantity("4");

    await waitFor(() => expect(term()).toBeInTheDocument());
  });

  it("stays during a status block, which gives no amounts", async () => {
    const api = handleDraft();
    api.checkAnswers = [
      answer({ kind: "customer-not-active", customerStatus: "BLOCKED" }),
    ];
    renderAt(editorPath);

    await send();
    await findAnnounced(blockedText);

    expect(term()).toBeInTheDocument();
  });
});

describe("result of a changed draft", () => {
  it.each([
    ["a confirmation", { kind: "allowed" }],
    ["a block", amountBlock],
  ])("drops %s as soon as the draft changes", async (_case, body) => {
    const api = handleDraft();
    api.checkAnswers = [answer(body)];
    api.saveResponses = [creditDraft(4, 2000, allowed)];
    let release = () => {};
    api.saveGate = new Promise((resolve) => {
      release = resolve;
    });
    renderAt(editorPath);
    await send();
    await findAnnounced(/crédito confirmado|envio bloqueado/i);

    await saveQuantity("4");

    await waitFor(() => expectNoResult());
    release();
    expect(await findSubmit()).toBeEnabled();
    expectNoResult();
  });

  it("ignores an answer that arrives after the draft changed", async () => {
    const api = handleDraft();
    const check = gated({ kind: "allowed" });
    api.checkAnswers = [check.respond];
    api.saveResponses = [creditDraft(4, 2000, allowed)];
    renderAt(editorPath);
    await send();
    await waitFor(() => expect(api.checks).toHaveLength(1));

    await saveQuantity("4");
    await screen.findByText("Alterações salvas");
    check.release();

    // Give the released answer time to be handled.
    await new Promise((resolve) => setTimeout(resolve, 50));
    expectNoResult();
    expect(await findSubmit()).toBeEnabled();
  });

  it("does not keep a result after leaving the draft", async () => {
    const api = handleDraft();
    api.checkAnswers = [answer({ kind: "allowed" })];
    const router = renderAt(editorPath);
    await send();
    await findAnnounced(confirmedText);

    await router.navigate(entryPath);
    await waitFor(() =>
      expect(screen.queryByRole("spinbutton")).not.toBeInTheDocument(),
    );
    await router.navigate(editorPath);

    expect(await findSubmit()).toBeEnabled();
    expectNoResult();
  });
});
