import { screen, waitFor, within } from "@testing-library/react";
import { HttpResponse } from "msw";
import { afterEach, describe, expect, it } from "vitest";

import { server } from "@/shared/testing/msw/server";

import {
  contractCustomers,
  contractProposals,
  PAYMENT_28,
  PAYMENT_30_60_90,
  registeredIpojuca,
} from "./contract-fixtures";
import {
  chosenCustomer,
  expectAlert,
  fields,
  problem,
  recordRequests,
  retype,
  showContractForm,
  shownValue,
  stubRegistration,
  withProposed,
} from "./contract-form-harness";

const created = () => HttpResponse.json(registeredIpojuca, { status: 201 });
const never = () => new Promise<Response>(() => {});

const SERVER_REFUSED =
  "O servidor não aceitou este valor. Confira e tente novamente.";
const SERVER_FAILURE =
  "O servidor não conseguiu responder corretamente. Tente novamente em instantes.";
const CONNECTION_FAILURE =
  "Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.";
const DUPLICATE =
  "Já existe um contrato com este número. Confira a lista de contratos.";

afterEach(() => {
  server.events.removeAllListeners();
});

function expectFieldError(input: HTMLElement, message: string) {
  expect(input).toHaveAttribute("aria-invalid", "true");
  expect(input).toHaveAccessibleDescription(expect.stringContaining(message));
}

async function savedBody(requests: Request[], index = 0) {
  return (await requests[index]!.clone().json()) as Record<string, unknown>;
}

describe("manager's contract form", () => {
  it("fills the Palmares form and chooses its confirmed customer", async () => {
    await showContractForm(contractProposals.palmares);

    expect(fields.number()).toHaveValue("CF-2026-005");
    expect(fields.startDate()).toHaveValue("01/03/2026");
    expect(fields.endDate()).toHaveValue("28/02/2027");
    expect(fields.noticeDays()).toHaveValue("60");
    expect(fields.autoRenew()).toBeChecked();
    expect(fields.hasAmendment()).not.toBeChecked();
    expect(fields.paymentTerms()).toHaveValue(PAYMENT_30_60_90);
    expect(fields.minVolume()).toHaveValue("50.000,00");
    expect(chosenCustomer()).toHaveTextContent(contractCustomers.palmares.name);
  });

  it("fills the Ipojuca amount as 35.000,00", async () => {
    await showContractForm();

    expect(fields.minVolume()).toHaveValue("35.000,00");
    expect(fields.paymentTerms()).toHaveValue(PAYMENT_28);
  });

  it("leaves a missing end date empty", async () => {
    await showContractForm(withProposed({ endDate: null }));

    expect(fields.endDate()).toHaveValue("");
  });

  it("shows the dd/mm/aaaa hint of each date as part of its description", async () => {
    await showContractForm();

    for (const input of [fields.startDate(), fields.endDate()]) {
      expect(input).toHaveAccessibleDescription(
        expect.stringContaining("dd/mm/aaaa"),
      );
    }
    expect(screen.getAllByText("dd/mm/aaaa")).toHaveLength(2);
  });

  it("describes each field with its document texts and warnings", async () => {
    await showContractForm();

    expect(fields.endDate()).toHaveAccessibleDescription(
      expect.stringContaining(
        "Prazo no documento: 12 (doze) meses, contados da data de sua assinatura",
      ),
    );
    expect(fields.endDate()).toHaveAccessibleDescription(
      expect.stringContaining("Fim calculado pelo prazo em meses. Confira."),
    );
    expect(fields.number()).toHaveAccessibleDescription(
      expect.stringContaining("No documento: CF-2025-019"),
    );
    expect(fields.hasAmendment()).toHaveAccessibleDescription(
      expect.stringContaining("Nenhum termo aditivo encontrado no documento."),
    );
  });

  it("lets every field be corrected without sending anything", async () => {
    const requests = recordRequests();
    const { actor } = await showContractForm();

    await retype(actor, fields.number(), "CF-2025-020");
    await retype(actor, fields.startDate(), "11/12/2025");
    await retype(actor, fields.endDate(), "10/12/2026");
    await retype(actor, fields.noticeDays(), "20");
    await actor.click(fields.autoRenew());
    await actor.click(fields.hasAmendment());
    await retype(actor, fields.paymentTerms(), "Boleto em 30 dias");
    await retype(actor, fields.minVolume(), "40.000,00");

    expect(fields.number()).toHaveValue("CF-2025-020");
    expect(fields.startDate()).toHaveValue("11/12/2025");
    expect(fields.endDate()).toHaveValue("10/12/2026");
    expect(fields.noticeDays()).toHaveValue("20");
    expect(fields.autoRenew()).toBeChecked();
    expect(fields.hasAmendment()).toBeChecked();
    expect(fields.paymentTerms()).toHaveValue("Boleto em 30 dias");
    expect(fields.minVolume()).toHaveValue("40.000,00");
    expect(requests).toEqual(["POST /api/v1/triage"]);
  });

  it("keeps a warning beside a field the manager corrected", async () => {
    const { actor } = await showContractForm({
      ...contractProposals.ipojuca,
      warnings: [{ code: "not_converted", field: "noticeDays" }],
    });
    const warning =
      "Não foi possível converter o texto do documento. Confira e preencha este valor.";

    await retype(actor, fields.noticeDays(), "30");

    expect(fields.noticeDays()).toHaveAccessibleDescription(
      expect.stringContaining(warning),
    );
  });

  it("keeps the values out of browser storage and the address", async () => {
    const address = window.location.href;
    const { actor } = await showContractForm();

    await retype(actor, fields.number(), "CF-2025-020");

    expect(window.localStorage).toHaveLength(0);
    expect(window.sessionStorage).toHaveLength(0);
    expect(window.location.href).toBe(address);
  });
});

describe("notice deadline in the form", () => {
  it("shows the proposed deadline while end and notice are unchanged", async () => {
    await showContractForm();

    expect(shownValue("Data limite de aviso")).toBe("24/11/2026");
  });

  it("says it is calculated on save once the end changes", async () => {
    const { actor } = await showContractForm();

    await retype(actor, fields.endDate(), "10/12/2026");

    expect(shownValue("Data limite de aviso")).toBe("Calculada ao salvar.");
  });

  it("says it is calculated on save once the notice days change", async () => {
    const { actor } = await showContractForm();

    await retype(actor, fields.noticeDays(), "30");

    expect(shownValue("Data limite de aviso")).toBe("Calculada ao salvar.");
  });

  it("says it is calculated on save when the proposal has none", async () => {
    await showContractForm(withProposed({ noticeDeadline: null }));

    expect(shownValue("Data limite de aviso")).toBe("Calculada ao salvar.");
  });
});

describe("saving the contract", () => {
  it("sends exactly the documented body once", async () => {
    const requests = stubRegistration(created);
    const { actor } = await showContractForm();

    await retype(actor, fields.number(), " CF-2025-019 ");
    await retype(actor, fields.paymentTerms(), "Boleto em 28 dias");
    await actor.click(fields.save());

    await screen.findByRole("heading", { name: "Contrato cadastrado" });
    expect(requests).toHaveLength(1);
    expect(await savedBody(requests)).toEqual({
      number: "CF-2025-019",
      customerId: contractCustomers.ipojuca.id,
      startDate: "2025-12-10",
      endDate: "2026-12-09",
      noticeDays: 15,
      autoRenew: false,
      hasAmendment: false,
      paymentTerms: "Boleto em 28 dias",
      minVolumeCents: 3_500_000,
    });
  });

  it("sends a one-digit day and month as YYYY-MM-DD", async () => {
    const requests = stubRegistration(created);
    const { actor } = await showContractForm(contractProposals.palmares);

    await retype(actor, fields.startDate(), "1/3/2026");
    await actor.click(fields.save());

    await waitFor(() => expect(requests).toHaveLength(1));
    expect(await savedBody(requests)).toMatchObject({
      startDate: "2026-03-01",
    });
  });

  it.each([
    ["35000", 3_500_000],
    ["35.000", 3_500_000],
    ["35.000,5", 3_500_050],
    ["35.000,00", 3_500_000],
  ])("sends the amount %j as %i cents", async (typed, cents) => {
    const requests = stubRegistration(created);
    const { actor } = await showContractForm();

    await retype(actor, fields.minVolume(), typed);
    await actor.click(fields.save());

    await waitFor(() => expect(requests).toHaveLength(1));
    expect(await savedBody(requests)).toMatchObject({ minVolumeCents: cents });
  });

  it("announces the save, ignores a second activation, and keeps the focus", async () => {
    const requests = stubRegistration(never);
    const { actor } = await showContractForm();

    await actor.click(fields.save());
    expect(await screen.findByText("Salvando o contrato…")).toBeInTheDocument();
    expect(
      screen.getByText("Salvando o contrato…").closest('[role="status"]'),
    ).not.toBeNull();
    expect(fields.save()).toHaveAttribute("aria-disabled", "true");
    expect(fields.save()).toHaveFocus();

    await actor.click(fields.save());
    await actor.keyboard("{Enter}");

    expect(requests).toHaveLength(1);
  });

  it("does not let the values change while the save is pending", async () => {
    stubRegistration(never);
    const { actor } = await showContractForm();

    await actor.click(fields.save());
    await screen.findByText("Salvando o contrato…");
    await actor.type(fields.number(), "X");
    await actor.click(fields.autoRenew());

    expect(fields.number()).toHaveValue("CF-2025-019");
    expect(fields.autoRenew()).not.toBeChecked();
  });
});

describe("form checked before saving", () => {
  it("refuses an impossible end date at the end, with no request", async () => {
    const requests = stubRegistration(created);
    const { actor } = await showContractForm();

    await retype(actor, fields.endDate(), "30/02/2027");
    await actor.click(fields.save());

    expectFieldError(fields.endDate(), "Esta data não existe.");
    expect(fields.endDate()).toHaveFocus();
    expect(requests).toHaveLength(0);
  });

  it("refuses an end before the start at the end", async () => {
    const requests = stubRegistration(created);
    const { actor } = await showContractForm();

    await retype(actor, fields.startDate(), "01/03/2026");
    await retype(actor, fields.endDate(), "28/02/2026");
    await actor.click(fields.save());

    expectFieldError(
      fields.endDate(),
      "O fim da vigência não pode ser anterior ao início.",
    );
    expect(requests).toHaveLength(0);
  });

  it("refuses a form without a customer at Cliente", async () => {
    const requests = stubRegistration(created);
    const { actor } = await showContractForm(
      withProposed({
        customer: { outcome: "not_found", match: null, options: [] },
      }),
    );

    await actor.click(fields.save());

    expect(fields.customer()).toHaveAccessibleDescription(
      expect.stringContaining("Escolha o cliente do contrato."),
    );
    expect(fields.search()).toHaveFocus();
    expect(requests).toHaveLength(0);
  });

  it.each(["35,000.00", "35.000,001"])(
    "refuses the amount %j",
    async (typed) => {
      const requests = stubRegistration(created);
      const { actor } = await showContractForm();

      await retype(actor, fields.minVolume(), typed);
      await actor.click(fields.save());

      expectFieldError(
        fields.minVolume(),
        "Informe o valor no formato 35.000,00.",
      );
      expect(requests).toHaveLength(0);
    },
  );

  it("shows every message and focuses the first invalid field", async () => {
    const { actor } = await showContractForm();

    await retype(actor, fields.number(), "");
    await retype(actor, fields.noticeDays(), "-1");
    await actor.click(fields.save());

    expectFieldError(fields.number(), "Informe o número do contrato.");
    expectFieldError(
      fields.noticeDays(),
      "Informe o aviso prévio em dias, de 0 a 365.",
    );
    expect(fields.number()).toHaveFocus();
  });

  it("removes a field's message when that field changes", async () => {
    const { actor } = await showContractForm();
    await retype(actor, fields.number(), "");
    await retype(actor, fields.noticeDays(), "-1");
    await actor.click(fields.save());

    await actor.type(fields.number(), "C");

    expect(fields.number()).not.toHaveAttribute("aria-invalid", "true");
    expect(screen.queryByText("Informe o número do contrato.")).toBeNull();
    expectFieldError(
      fields.noticeDays(),
      "Informe o aviso prévio em dias, de 0 a 365.",
    );
  });
});

describe("successful registration", () => {
  it("confirms the Ipojuca save and moves the focus there", async () => {
    stubRegistration(created);
    const { actor, onContractRegistered } = await showContractForm();

    await actor.click(fields.save());

    const heading = await screen.findByRole("heading", {
      name: "Contrato cadastrado",
    });
    await waitFor(() => expect(heading).toHaveFocus());
    // The card of the saved contract, whose header strip holds the heading.
    const confirmation = heading.closest<HTMLElement>(
      "[data-proposal-confirmation]",
    )!;
    expect(confirmation).toHaveTextContent("CF-2025-019");
    expect(confirmation).toHaveTextContent("Construções Ipojuca S.A.");
    expect(confirmation).toHaveTextContent("Data limite de aviso: 24/11/2026");
    expect(
      within(confirmation).getByRole("link", {
        name: "Ver em Contratos e avisos",
      }),
    ).toHaveAttribute("href", "/contratos");
    expect(
      screen.queryByRole("button", { name: "Salvar contrato" }),
    ).toBeNull();
    expect(onContractRegistered).toHaveBeenCalledTimes(1);
  });

  it("keeps the form and refreshes the list after a 201 outside the contract", async () => {
    stubRegistration(() =>
      HttpResponse.json({ ...registeredIpojuca, number: 19 }, { status: 201 }),
    );
    const { actor, onContractRegistered } = await showContractForm();

    await actor.click(fields.save());

    await expectAlert(
      "O contrato pode ter sido salvo, mas a resposta veio incompleta. Confira a lista de contratos antes de tentar de novo.",
    );
    expect(fields.number()).toHaveValue("CF-2025-019");
    expect(onContractRegistered).toHaveBeenCalledTimes(1);
  });
});

describe("registration failures", () => {
  it("marks the end refused by a 400, without the server text", async () => {
    stubRegistration(
      problem(400, {
        errors: [{ path: "endDate", message: "SERVER MESSAGE" }],
      }),
    );
    const { actor } = await showContractForm();

    await actor.click(fields.save());

    await waitFor(() => expectFieldError(fields.endDate(), SERVER_REFUSED));
    expect(fields.endDate()).toHaveFocus();
    expect(fields.endDate()).toHaveValue("09/12/2026");
    expect(document.body).not.toHaveTextContent("SERVER");
  });

  it("marks the customer refused by a 400 at Cliente", async () => {
    stubRegistration(
      problem(400, { errors: [{ path: "customerId", message: "x" }] }),
    );
    const { actor } = await showContractForm();

    await actor.click(fields.save());

    await waitFor(() =>
      expect(fields.customer()).toHaveAccessibleDescription(
        expect.stringContaining(SERVER_REFUSED),
      ),
    );
  });

  it("announces a 400 that names no field above the save", async () => {
    stubRegistration(
      problem(400, { errors: [{ path: "file", message: "x" }] }),
    );
    const { actor } = await showContractForm();

    await actor.click(fields.save());

    await expectAlert(
      "Não foi possível salvar o contrato. Confira os campos e tente novamente.",
    );
    expect(fields.save()).toHaveFocus();
  });

  it("shows a 404 at Cliente and focuses the customer choice", async () => {
    stubRegistration(problem(404));
    const { actor } = await showContractForm();

    await actor.click(fields.save());

    await waitFor(() =>
      expect(fields.customer()).toHaveAccessibleDescription(
        expect.stringContaining(
          "Este cliente não foi encontrado. Escolha outro cliente.",
        ),
      ),
    );
    expect(
      screen.getByRole("radio", { name: /Construções Ipojuca S\.A\./ }),
    ).toHaveFocus();
    expect(fields.number()).toHaveValue("CF-2025-019");
  });

  it("shows a 409 at the number and focuses it", async () => {
    stubRegistration(problem(409));
    const { actor } = await showContractForm();

    await actor.click(fields.save());

    await waitFor(() => expectFieldError(fields.number(), DUPLICATE));
    expect(fields.number()).toHaveFocus();
    expect(fields.paymentTerms()).toHaveValue(PAYMENT_28);
  });

  it.each([
    [401, "Sua sessão terminou. Entre novamente."],
    [403, "Seu perfil não tem permissão para cadastrar contratos."],
  ])("announces %i and checks the session again", async (status, message) => {
    stubRegistration(problem(status));
    const { actor, onUnauthorized } = await showContractForm();

    await actor.click(fields.save());

    await expectAlert(message);
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
    expect(document.body).not.toHaveTextContent("SERVER");
  });

  it.each([
    ["a 500", problem(500), SERVER_FAILURE],
    [
      "an error outside the contract",
      () => HttpResponse.json({ unexpected: true }, { status: 418 }),
      SERVER_FAILURE,
    ],
    ["no connection", () => HttpResponse.error(), CONNECTION_FAILURE],
  ])(
    "announces %s above the save without repeating it",
    async (_, respond, message) => {
      const requests = stubRegistration(respond);
      const { actor, onUnauthorized } = await showContractForm();

      await actor.click(fields.save());

      await expectAlert(message);
      expect(fields.save()).toHaveFocus();
      expect(fields.number()).toHaveValue("CF-2025-019");
      await new Promise((resolve) => setTimeout(resolve, 100));
      expect(requests).toHaveLength(1);
      expect(onUnauthorized).not.toHaveBeenCalled();
    },
  );

  it("sends again after a 409 and removes the earlier message", async () => {
    const requests = stubRegistration(problem(409), created);
    const { actor } = await showContractForm();
    await actor.click(fields.save());
    await waitFor(() => expectFieldError(fields.number(), DUPLICATE));

    await retype(actor, fields.number(), "CF-2025-099");
    await actor.click(fields.save());

    await screen.findByRole("heading", { name: "Contrato cadastrado" });
    expect(requests).toHaveLength(2);
    expect(await savedBody(requests, 1)).toMatchObject({
      number: "CF-2025-099",
    });
    expect(screen.queryByText(DUPLICATE)).toBeNull();
  });

  it("removes a general message when the manager saves again", async () => {
    stubRegistration(problem(500), never);
    const { actor } = await showContractForm();
    await actor.click(fields.save());
    await expectAlert(SERVER_FAILURE);

    await actor.click(fields.save());

    await waitFor(() => expect(screen.queryByText(SERVER_FAILURE)).toBeNull());
  });
});

describe("only Salvar contrato saves", () => {
  it.each([
    ["Número do contrato", fields.number],
    ["Renovação automática", fields.autoRenew],
    ["the chosen customer", () => screen.getByRole("radio")],
  ])("does not save on Enter in %s", async (_, control) => {
    const requests = stubRegistration(created);
    const { actor } = await showContractForm();

    control().focus();
    await actor.keyboard("{Enter}");
    await new Promise((resolve) => setTimeout(resolve, 100));

    expect(requests).toHaveLength(0);
  });

  it("still takes a new line with Enter in the payment terms", async () => {
    const { actor } = await showContractForm();

    await actor.type(fields.paymentTerms(), "{Enter}Boleto");

    expect(fields.paymentTerms()).toHaveValue(`${PAYMENT_28}
Boleto`);
  });

  it("saves with Enter on Salvar contrato", async () => {
    const requests = stubRegistration(created);
    const { actor } = await showContractForm();

    fields.save().focus();
    await actor.keyboard("{Enter}");

    await waitFor(() => expect(requests).toHaveLength(1));
  });
});

describe("nothing-saved notices", () => {
  const notices = [
    "Esta é uma proposta para você conferir. Nada foi salvo.",
    "Confira os valores. Nada foi salvo.",
  ];

  function expectNotices() {
    for (const notice of notices) {
      expect(screen.getByText(notice)).toBeInTheDocument();
    }
  }

  it("replaces both with the confirmation after a successful save", async () => {
    stubRegistration(created);
    const { actor } = await showContractForm();
    expectNotices();

    await actor.click(fields.save());

    await screen.findByRole("heading", { name: "Contrato cadastrado" });
    for (const notice of notices) {
      expect(screen.queryByText(notice)).toBeNull();
    }
  });

  it.each([
    [
      "a 400",
      problem(400),
      "Não foi possível salvar o contrato. Confira os campos e tente novamente.",
    ],
    ["a 409", problem(409), DUPLICATE],
    ["a 500", problem(500), SERVER_FAILURE],
    ["no connection", () => HttpResponse.error(), CONNECTION_FAILURE],
  ])("keeps both after %s", async (_, respond, message) => {
    stubRegistration(respond);
    const { actor } = await showContractForm();

    await actor.click(fields.save());

    expect(await screen.findByText(message)).toBeInTheDocument();
    expectNotices();
  });

  const incomplete = () =>
    HttpResponse.json({ unexpected: true }, { status: 201 });
  const MAY_BE_SAVED =
    "O contrato pode ter sido salvo, mas a resposta veio incompleta. Confira a lista de contratos antes de tentar de novo.";

  function expectNoNotices() {
    for (const notice of notices) {
      expect(screen.queryByText(notice)).toBeNull();
    }
    expect(document.body).not.toHaveTextContent("Nada foi salvo");
  }

  it("shows neither after a 201 outside the contract", async () => {
    stubRegistration(incomplete);
    const { actor } = await showContractForm();

    await actor.click(fields.save());

    await expectAlert(MAY_BE_SAVED);
    expectNoNotices();
  });

  it("does not bring them back when saving again fails", async () => {
    stubRegistration(incomplete, problem(409));
    const { actor } = await showContractForm();
    await actor.click(fields.save());
    await expectAlert(MAY_BE_SAVED);

    await actor.click(fields.save());

    expect(await screen.findByText(DUPLICATE)).toBeInTheDocument();
    expectNoNotices();
  });
});
