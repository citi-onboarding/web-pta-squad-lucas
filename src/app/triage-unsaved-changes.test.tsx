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

import { contracts } from "@/features/contracts/__tests__/fixtures";
import {
  contractCustomers,
  contractProposals,
  contractResult,
  registeredIpojuca,
} from "@/features/document-triage/__tests__/contract-fixtures";
import { server } from "@/shared/testing/msw/server";
import { apiUrl } from "@/shared/testing/test-api-client";

import {
  clickSignOut,
  endSessionOnSignOut,
  expectSignedOut,
  handleSession,
  renderAt,
  unauthorized,
} from "./testing/router-harness";

const TITLE = "Descartar as alterações do contrato?";
const BODY = "As alterações feitas na proposta ainda não foram salvas.";
const KEEP = "Continuar editando";
const DISCARD = "Descartar alterações";

const twoOptions = {
  ...contractProposals.ipojuca,
  proposed: {
    ...contractProposals.ipojuca.proposed,
    customer: {
      outcome: "needs_choice" as const,
      match: null,
      options: [contractCustomers.sobral, contractCustomers.ipojuca],
    },
  },
};

const created = () => HttpResponse.json(registeredIpojuca, { status: 201 });

function handleServer({
  proposal = contractProposals.ipojuca,
  register = created,
}: {
  proposal?: typeof contractProposals.ipojuca | typeof twoOptions;
  register?: () => Response;
} = {}) {
  const triageRequests: Request[] = [];

  server.use(
    http.post(apiUrl("api/v1/triage"), ({ request }) => {
      triageRequests.push(request.clone());

      return HttpResponse.json(contractResult(proposal));
    }),
    http.get(apiUrl("api/v1/contracts"), () => HttpResponse.json(contracts)),
    http.post(apiUrl("api/v1/contracts"), register),
  );

  return triageRequests;
}

const fileInput = () =>
  document.querySelector<HTMLInputElement>('input[type="file"]')!;
const pdf = (name: string) =>
  new File(["%PDF-1.7 test"], name, { type: "application/pdf" });
const sendButton = () =>
  screen.getByRole("button", { name: "Enviar para triagem" });
// With a result on screen, the same send button reads "Reanalisar".
const sendAgainButton = () =>
  screen.getByRole("button", { name: "Reanalisar" });
// The heading of the contracts page that the menu opens.
const CONTRACTS_PAGE = "Contratos e avisos";
const numberField = () =>
  screen.getByRole("textbox", { name: "Número do contrato" });
const dialog = () => screen.queryByRole("dialog", { name: TITLE });
const choose = (button: string) =>
  userEvent
    .setup()
    .click(within(dialog()!).getByRole("button", { name: button }));
const menuLink = (name: string) =>
  within(screen.getByRole("navigation")).getByRole("link", { name });
const heading = (name: string) =>
  screen.findByRole("heading", { level: 1, name });

// Whether the browser would ask before reloading or closing the page. Some
// browsers ask only when returnValue is set, others when the default is
// prevented, so a page that asks does both.
function asksOnReload() {
  const event = new Event("beforeunload", { cancelable: true });
  // An own property, so the value the page sets can be read back as is.
  Object.defineProperty(event, "returnValue", {
    value: undefined,
    writable: true,
  });
  window.dispatchEvent(event);

  const returnValue = (event as Event & { returnValue?: unknown }).returnValue;
  expect(event.defaultPrevented ? returnValue : "").toBe("");

  return event.defaultPrevented;
}

async function triage({ isForm = true } = {}) {
  await heading("Triagem de documentos");
  const actor = userEvent.setup();
  await actor.upload(fileInput(), pdf("contrato.pdf"));
  await actor.click(sendButton());
  await screen.findByRole("heading", {
    name: "Proposta de cadastro do contrato",
  });
  if (isForm) {
    await screen.findByRole("button", { name: "Salvar contrato" });
  }

  return actor;
}

async function openChangedForm(
  options: Parameters<typeof handleServer>[0] = {},
) {
  handleSession("MANAGER");
  const triageRequests = handleServer(options);
  const router = renderAt("/triagem");
  const actor = await triage();
  await actor.type(numberField(), "-X");

  return { actor, router, triageRequests };
}

async function expectDialog() {
  await waitFor(() => expect(dialog()).toBeInTheDocument());
}

function expectFormKept(router: ReturnType<typeof renderAt>) {
  expect(dialog()).toBeNull();
  expect(router.state.location.pathname).toBe("/triagem");
  expect(numberField()).toHaveValue("CF-2025-019-X");
}

describe("leaving the page with unsaved contract changes", () => {
  it("asks, with Continuar editando focused first", async () => {
    const { actor } = await openChangedForm();

    await actor.click(menuLink("Contratos e avisos"));

    await expectDialog();
    expect(dialog()).toHaveTextContent(BODY);
    expect(within(dialog()!).getByRole("button", { name: KEEP })).toHaveFocus();
    expect(
      within(dialog()!).getByRole("button", { name: DISCARD }),
    ).toBeInTheDocument();
  });

  it("keeps the page and the values on Continuar editando", async () => {
    const { actor, router } = await openChangedForm();
    await actor.click(menuLink("Contratos e avisos"));
    await expectDialog();

    await choose(KEEP);

    expectFormKept(router);
    expect(menuLink("Contratos e avisos")).toHaveFocus();
  });

  it("opens the other page on Descartar alterações", async () => {
    const { actor, router } = await openChangedForm();
    await actor.click(menuLink("Contratos e avisos"));
    await expectDialog();

    await choose(DISCARD);

    await heading(CONTRACTS_PAGE);
    expect(router.state.location.pathname).toBe("/contratos");
    expect(dialog()).toBeNull();
  });

  it("continues editing on Escape", async () => {
    const { actor, router } = await openChangedForm();
    await actor.click(menuLink("Contratos e avisos"));
    await expectDialog();

    // jsdom has no native Escape handling for dialogs: this is its event.
    fireEvent(dialog()!, new Event("cancel", { cancelable: true }));

    expectFormKept(router);
  });

  it("asks on back", async () => {
    handleSession("MANAGER");
    handleServer();
    const router = renderAt("/contratos");
    await heading(CONTRACTS_PAGE);
    await act(() => router.navigate("/triagem"));
    const actor = await triage();
    await actor.type(numberField(), "-X");

    await act(() => router.navigate(-1));

    await expectDialog();
    await choose(KEEP);
    expectFormKept(router);
  });

  it("asks on forward", async () => {
    handleSession("MANAGER");
    handleServer();
    const router = renderAt("/triagem");
    await heading("Triagem de documentos");
    await act(() => router.navigate("/contratos"));
    await heading(CONTRACTS_PAGE);
    await act(() => router.navigate(-1));
    const actor = await triage();
    await actor.type(numberField(), "-X");

    await act(() => router.navigate(1));

    await expectDialog();
    await choose(KEEP);
    expectFormKept(router);
  });

  it("asks when only the chosen customer changed", async () => {
    handleSession("MANAGER");
    handleServer({ proposal: twoOptions });
    renderAt("/triagem");
    const actor = await triage();
    await actor.click(
      screen.getByRole("radio", { name: /Construções Sobral/ }),
    );

    await actor.click(menuLink("Contratos e avisos"));

    await expectDialog();
  });

  it("asks after a save that failed", async () => {
    const { actor } = await openChangedForm({
      register: () => HttpResponse.json({ status: 409 }, { status: 409 }),
    });
    await actor.click(screen.getByRole("button", { name: "Salvar contrato" }));
    await screen.findByText(/Já existe um contrato com este número/);

    await actor.click(menuLink("Contratos e avisos"));

    await expectDialog();
  });

  it("does not ask for the menu entry of the same page", async () => {
    const { actor, router } = await openChangedForm();

    await actor.click(menuLink("Triagem de documentos"));

    expectFormKept(router);
  });
});

describe("another file or sending again with unsaved changes", () => {
  it("keeps the earlier file, result, and values on Continuar editando", async () => {
    const { actor, router, triageRequests } = await openChangedForm();

    await actor.upload(fileInput(), pdf("outro.pdf"));
    await expectDialog();
    await choose(KEEP);

    expectFormKept(router);
    expect(screen.getAllByText("contrato.pdf").length).toBeGreaterThan(0);
    expect(screen.queryByText("outro.pdf")).toBeNull();
    expect(triageRequests).toHaveLength(1);
  });

  it("asks again when the same other file is chosen after continuing", async () => {
    const { actor } = await openChangedForm();
    const other = pdf("outro.pdf");
    await actor.upload(fileInput(), other);
    await expectDialog();
    await choose(KEEP);

    await actor.upload(fileInput(), other);

    await expectDialog();
  });

  it("replaces the file and removes the result on Descartar alterações", async () => {
    const { actor } = await openChangedForm();
    await actor.upload(fileInput(), pdf("outro.pdf"));
    await expectDialog();

    await choose(DISCARD);

    expect(screen.getAllByText("outro.pdf").length).toBeGreaterThan(0);
    expect(
      screen.queryByRole("button", { name: "Salvar contrato" }),
    ).toBeNull();
    expect(asksOnReload()).toBe(false);
  });

  // What a browser reports when dismissing the picker leaves no file chosen.
  const dismissFileSelection = () =>
    fireEvent.change(fileInput(), { target: { files: [] } });

  it("asks when the file selection is dismissed, and keeps all on Continuar editando", async () => {
    const { router, triageRequests } = await openChangedForm();

    dismissFileSelection();

    await expectDialog();
    await choose(KEEP);
    expectFormKept(router);
    expect(screen.getAllByText("contrato.pdf").length).toBeGreaterThan(0);
    expect(triageRequests).toHaveLength(1);
  });

  it("removes the file and the result when a dismissed selection is discarded", async () => {
    await openChangedForm();
    dismissFileSelection();
    await expectDialog();

    await choose(DISCARD);

    expect(screen.queryByText("contrato.pdf")).toBeNull();
    expect(
      screen.getByText("Arraste seu documento até aqui"),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Salvar contrato" }),
    ).toBeNull();
  });

  it("does not send again until the changes are discarded", async () => {
    const { actor, router, triageRequests } = await openChangedForm();

    await actor.click(sendAgainButton());
    await expectDialog();
    await choose(KEEP);

    expectFormKept(router);
    expect(triageRequests).toHaveLength(1);

    await actor.click(sendAgainButton());
    await expectDialog();
    await choose(DISCARD);

    await waitFor(() => expect(triageRequests).toHaveLength(2));
    await waitFor(() => expect(numberField()).toHaveValue("CF-2025-019"));
  });
});

describe("reload or close", () => {
  it("asks only while there are unsaved changes", async () => {
    handleSession("MANAGER");
    handleServer();
    renderAt("/triagem");
    const actor = await triage();
    expect(asksOnReload()).toBe(false);

    await actor.type(numberField(), "-X");
    expect(asksOnReload()).toBe(true);

    await actor.type(numberField(), "{Backspace}{Backspace}");
    expect(asksOnReload()).toBe(false);
  });

  it("does not ask after a successful save", async () => {
    const { actor, router } = await openChangedForm();
    await actor.click(screen.getByRole("button", { name: "Salvar contrato" }));
    await screen.findByRole("heading", { name: "Contrato cadastrado" });

    expect(asksOnReload()).toBe(false);
    await actor.click(menuLink("Contratos e avisos"));

    await heading(CONTRACTS_PAGE);
    expect(router.state.location.pathname).toBe("/contratos");
    expect(dialog()).toBeNull();
  });
});

describe("nothing to protect", () => {
  it("does not ask for an unchanged form", async () => {
    handleSession("MANAGER");
    handleServer();
    const router = renderAt("/triagem");
    const actor = await triage();

    await actor.click(menuLink("Contratos e avisos"));

    await heading(CONTRACTS_PAGE);
    expect(router.state.location.pathname).toBe("/contratos");
  });

  it("does not ask a seller", async () => {
    handleSession("SELLER");
    const triageRequests = handleServer();
    renderAt("/triagem");
    const actor = await triage({ isForm: false });

    expect(asksOnReload()).toBe(false);
    await actor.upload(fileInput(), pdf("outro.pdf"));

    expect(dialog()).toBeNull();
    expect(triageRequests).toHaveLength(1);
  });

  it("does not block signing out", async () => {
    const { session } = handleSession("MANAGER");
    handleServer();
    endSessionOnSignOut(session);
    const router = renderAt("/triagem");
    const actor = await triage();
    await actor.type(numberField(), "-X");

    await clickSignOut();

    await expectSignedOut(router);
    expect(dialog()).toBeNull();
  });

  it("does not block the sign-in page when the session ends", async () => {
    const { session } = handleSession("MANAGER");
    handleServer({
      register: () => {
        session.active = false;

        return unauthorized();
      },
    });
    const router = renderAt("/triagem");
    const actor = await triage();
    await actor.type(numberField(), "-X");

    await actor.click(screen.getByRole("button", { name: "Salvar contrato" }));

    await expectSignedOut(router);
    expect(dialog()).toBeNull();
    expect(asksOnReload()).toBe(false);
  });

  it("does not keep the form after discarding and returning", async () => {
    const { actor, router, triageRequests } = await openChangedForm();
    await actor.click(menuLink("Contratos e avisos"));
    await expectDialog();
    await choose(DISCARD);
    await heading(CONTRACTS_PAGE);

    await act(() => router.navigate("/triagem"));
    await heading("Triagem de documentos");

    expect(
      screen.queryByRole("button", { name: "Salvar contrato" }),
    ).toBeNull();
    expect(window.localStorage).toHaveLength(0);
    expect(window.sessionStorage).toHaveLength(0);
    expect(router.state.location.search).toBe("");
    expect(router.state.location.hash).toBe("");
    expect(triageRequests).toHaveLength(1);
  });
});

// A browser can deliver the next action before React has run the work it left
// for later. act() would run all of it first, so these tests change the field
// and act in the same task, without it.
describe("acting right after the first change", () => {
  function changeNumberAndAtOnce(action: () => void) {
    const environment = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };
    const before = environment.IS_REACT_ACT_ENVIRONMENT;
    environment.IS_REACT_ACT_ENVIRONMENT = false;

    try {
      const input = numberField();
      Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value",
      )!.set!.call(input, "CF-2025-019-X");
      input.dispatchEvent(new Event("input", { bubbles: true }));
      action();
    } finally {
      environment.IS_REACT_ACT_ENVIRONMENT = before;
    }
  }

  async function openForm() {
    handleSession("MANAGER");
    const triageRequests = handleServer();
    const router = renderAt("/triagem");
    await triage();

    return { router, triageRequests };
  }

  it("asks before leaving by the menu", async () => {
    const { router } = await openForm();
    const link = menuLink("Contratos e avisos");

    changeNumberAndAtOnce(() => link.click());

    await expectDialog();
    expect(router.state.location.pathname).toBe("/triagem");
  });

  it("asks before sending again", async () => {
    const { triageRequests } = await openForm();
    const send = sendAgainButton();

    changeNumberAndAtOnce(() => send.click());

    await expectDialog();
    expect(triageRequests).toHaveLength(1);
  });

  it("has the browser ask before a reload", async () => {
    await openForm();
    let asked = false;

    changeNumberAndAtOnce(() => {
      asked = asksOnReload();
    });

    expect(asked).toBe(true);
  });
});
