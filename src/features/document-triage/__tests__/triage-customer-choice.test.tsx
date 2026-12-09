import { QueryClient } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { createTestApiClient } from "@/shared/testing/test-api-client";
import { TestProviders } from "@/shared/testing/test-providers";

import { TriageScreen } from "../components/triage-screen";
import { customer, triageResult } from "./fixtures";

const GROUP = "Escolha o cliente";
const CHOSEN = "Cliente escolhido";
const MANUAL_FOOTER = "Cliente: seleção manual. Nada foi salvo.";
const WAITING_FOOTER = "Cliente: aguardando escolha. Nada foi salvo.";
const CNPJS = [
  "12.345.678/0001-95",
  "11.222.333/0001-81",
  "00.000.000/0001-91",
];

const options = [
  customer(1),
  { ...customer(2), cnpj: "11222333000181" },
  { ...customer(3), cnpj: "00000000000191" },
];

function needsChoice(chosenFrom = options) {
  return {
    ...triageResult,
    customer: { outcome: "needs_choice", match: null, options: chosenFrom },
  };
}

function renderScreen(
  body: unknown = needsChoice(),
  queryClient?: QueryClient,
) {
  const fetch = vi.fn<typeof globalThis.fetch>(() =>
    Promise.resolve(Response.json(body)),
  );
  const view = render(
    <TestProviders queryClient={queryClient}>
      <TriageScreen
        onDraftOpened={() => undefined}
        apiClient={createTestApiClient({ fetch })}
        onUnauthorized={vi.fn()}
      />
    </TestProviders>,
  );

  return { ...view, fetch };
}

async function choose(name = "order.pdf") {
  await userEvent
    .setup()
    .upload(
      document.querySelector<HTMLInputElement>('input[type="file"]')!,
      new File(["%PDF-1.7 test"], name, { type: "application/pdf" }),
    );
}

const send = () =>
  userEvent
    .setup()
    .click(
      screen.getByRole("button", { name: /Enviar para triagem|Reanalisar/ }),
    );

async function showResult(body: unknown = needsChoice()) {
  const view = renderScreen(body);
  await choose();
  await send();
  await screen.findByText(triageResult.reason);

  return view;
}

const group = () => screen.getByRole("group", { name: GROUP });
const radios = () => within(group()).getAllByRole("radio");
const pick = (index: number) => userEvent.setup().click(radios()[index]!);

// The status that announces the choice and shows who was chosen.
function chosenStatus() {
  return screen
    .queryAllByRole("status")
    .find(({ textContent }) => textContent?.includes(CHOSEN));
}

function expectChosen(index: number) {
  expect(radios().map((radio) => (radio as HTMLInputElement).checked)).toEqual(
    radios().map((_, position) => position === index),
  );
  const status = chosenStatus();
  expect(status, "the chosen customer is announced").toBeDefined();
  expect(status).toHaveTextContent(options[index]!.name);
  expect(status).toHaveTextContent(options[index]!.erpId);
  expect(status).toHaveTextContent(CNPJS[index]!);
  expect(screen.getByText(MANUAL_FOOTER)).toBeInTheDocument();
  expect(status).toHaveTextContent("Cliente escolhido · seleção manual");
  expect(status).toHaveTextContent(
    "A escolha vale apenas nesta tela e não foi salva.",
  );
  expect(screen.queryByText(WAITING_FOOTER)).not.toBeInTheDocument();
  for (const other of options.filter((_, position) => position !== index)) {
    expect(status).not.toHaveTextContent(other.name);
  }
}

function expectNoChoiceMade() {
  expect(document.body).not.toHaveTextContent(CHOSEN);
  expect(screen.queryByText(MANUAL_FOOTER)).not.toBeInTheDocument();
  for (const radio of screen.queryAllByRole("radio")) {
    expect(radio).not.toBeChecked();
  }
}

describe("customer choice offered", () => {
  it("says that a person must choose and that none is chosen yet", async () => {
    await showResult();

    expect(
      screen.getByText(
        "Conferência necessária · sem correspondência automática",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Uma pessoa deve escolher o cliente entre as opções:"),
    ).toBeInTheDocument();
    expect(screen.getByText(WAITING_FOOTER)).toBeInTheDocument();
  });

  it("offers one named group with the options in the order received", async () => {
    await showResult();

    expect(radios()).toHaveLength(3);
    radios().forEach((radio, index) => {
      const { name, erpId } = options[index]!;
      for (const part of [name, erpId, CNPJS[index]!]) {
        expect(radio).toHaveAccessibleName(expect.stringContaining(part));
      }
    });
    expect(
      new Set(radios().map((radio) => radio.getAttribute("name"))).size,
    ).toBe(1);
  });

  it("chooses nothing in advance", async () => {
    await showResult();

    expect(radios()).toHaveLength(3);
    expectNoChoiceMade();
  });

  it("does not choose a single option in advance", async () => {
    await showResult(needsChoice([customer(1)]));

    expect(radios()).toHaveLength(1);
    expectNoChoiceMade();
  });

  it("tells apart customers with the same name by code and CNPJ", async () => {
    await showResult(
      needsChoice(options.map((option) => ({ ...option, name: "Same Name" }))),
    );

    radios().forEach((radio, index) => {
      expect(radio).toHaveAccessibleName(
        expect.stringContaining(CNPJS[index]!),
      );
      expect(radio).toHaveAccessibleName(
        expect.stringContaining(options[index]!.erpId),
      );
    });
  });

  it.each([
    ["confirmed", { outcome: "confirmed", match: customer(1), options: [] }],
    ["not_found", { outcome: "not_found", match: null, options: [] }],
  ])("offers no choice for %s", async (_, decision) => {
    await showResult({ ...triageResult, customer: decision });

    expect(screen.queryByRole("group", { name: GROUP })).toBeNull();
    expect(screen.queryByRole("radio")).toBeNull();
    expect(document.body).not.toHaveTextContent(CHOSEN);
  });
});

describe("customer chosen", () => {
  it("shows the chosen customer with the notice that it was not saved", async () => {
    await showResult();

    await pick(1);

    expectChosen(1);
  });

  it("changes the choice", async () => {
    await showResult();
    await pick(1);

    await pick(2);

    expectChosen(2);
  });

  it("never presents the chosen customer as confirmed", async () => {
    await showResult();

    await pick(0);

    expectChosen(0);
    expect(document.body).not.toHaveTextContent(/confirmad/i);
  });

  it("sends no request, stores nothing and keeps the rest of the result", async () => {
    const { fetch } = await showResult();

    await pick(0);
    await pick(2);

    expect(fetch).toHaveBeenCalledTimes(1);
    expect(window.localStorage).toHaveLength(0);
    expect(window.sessionStorage).toHaveLength(0);
    for (const text of [
      "Pedido",
      triageResult.reason,
      triageResult.notes[0]!,
      ...triageResult.steps.map((step) => step.description),
    ]) {
      expect(screen.getByText(text)).toBeInTheDocument();
    }
  });
});

describe("customer choice by keyboard and screen reader", () => {
  async function tabToGroup() {
    const actor = userEvent.setup();

    for (let turn = 0; turn < 10; turn++) {
      await actor.tab();
      if (radios().includes(document.activeElement as HTMLElement)) break;
    }

    return actor;
  }

  it("is reached with Tab and operated with Space and arrows", async () => {
    await showResult();

    const actor = await tabToGroup();
    expect(radios()[0]).toHaveFocus();
    expectNoChoiceMade();

    await actor.keyboard(" ");
    expectChosen(0);
    expect(radios()[0]).toHaveFocus();

    await actor.keyboard("{ArrowDown}");
    expectChosen(1);
    expect(radios()[1]).toHaveFocus();

    await actor.keyboard("{ArrowUp}");
    expectChosen(0);
    expect(radios()[0]).toHaveFocus();
  });

  it("announces the choice in a status that existed before it, keeping focus", async () => {
    await showResult();
    const before = screen.getAllByRole("status");

    await pick(1);

    expect(before).toContain(chosenStatus());
    expect(chosenStatus()).toHaveTextContent(options[1]!.name);
    expect(radios()[1]).toHaveFocus();
  });
});

describe("customer choice lifetime", () => {
  async function showChoice() {
    const view = await showResult();
    await pick(1);
    expectChosen(1);

    return view;
  }

  it("is removed when another file is chosen", async () => {
    await showChoice();

    await choose("second.pdf");

    expect(screen.queryByRole("radio")).toBeNull();
    expectNoChoiceMade();
  });

  it("is removed when the file is sent again", async () => {
    const { fetch } = await showChoice();

    await send();
    await screen.findByText(triageResult.reason);

    expect(fetch).toHaveBeenCalledTimes(2);
    expect(radios()).toHaveLength(3);
    expectNoChoiceMade();
  });

  it("is gone when the screen is opened again", async () => {
    const queryClient = new QueryClient();
    const first = renderScreen(needsChoice(), queryClient);
    await choose();
    await send();
    await screen.findByText(triageResult.reason);
    await pick(1);
    first.unmount();

    const second = renderScreen(needsChoice(), queryClient);

    expect(screen.queryByText(triageResult.reason)).toBeNull();
    expect(screen.queryByRole("radio")).toBeNull();
    expectNoChoiceMade();
    expect(second.fetch).not.toHaveBeenCalled();
  });
});
