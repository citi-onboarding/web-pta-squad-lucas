import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";

import { server } from "@/shared/testing/msw/server";
import { createTestApiClient } from "@/shared/testing/test-api-client";
import { TestProviders } from "@/shared/testing/test-providers";

import { TriageScreen } from "../components/triage-screen";
import type { ContractProposal } from "../types/contract-proposal";
import {
  contractCustomers,
  contractProposals,
  contractResult,
  registeredIpojuca,
} from "./contract-fixtures";
import {
  TRIAGE_URL,
  fields,
  problem,
  retype,
  showContractForm,
  stubRegistration,
  withProposed,
} from "./contract-form-harness";

// The presentation of the proposal (spec: contract proposal summary, marks of
// each value, proposal sections, long document texts, term timeline, save
// action and outcomes on screen).

const HEADING = "Proposta de cadastro do contrato";
const ipojuca = contractProposals.ipojuca;
const LONG_RENEWAL = `${"A renovação depende de termo aditivo e de aviso por escrito. ".repeat(5)}Fim.`;

const twoOptions = withProposed({
  customer: {
    outcome: "needs_choice",
    match: null,
    options: [contractCustomers.sobral, contractCustomers.ipojuca],
  },
});

const withRenewal = (renewal: string): ContractProposal => ({
  ...ipojuca,
  asWritten: { ...ipojuca.asWritten, renewal },
});

async function showToSeller(proposal: ContractProposal = ipojuca) {
  server.use(
    http.post(TRIAGE_URL, () => HttpResponse.json(contractResult(proposal))),
  );
  render(
    <TestProviders>
      <TriageScreen
        apiClient={createTestApiClient()}
        onUnauthorized={vi.fn()}
        reader={{ id: "seller-1", role: "SELLER" }}
      />
    </TestProviders>,
  );
  const actor = userEvent.setup();
  await actor.upload(
    document.querySelector<HTMLInputElement>('input[type="file"]')!,
    new File(["%PDF-1.7 test"], "contrato.pdf", { type: "application/pdf" }),
  );
  await actor.click(
    screen.getByRole("button", { name: "Enviar para triagem" }),
  );
  await screen.findByRole("heading", { name: HEADING });

  return actor;
}

function summary() {
  return screen.getByRole("heading", { name: HEADING }).closest("header")!;
}

function counts() {
  return within(screen.getByRole("list", { name: "Resumo dos valores" }))
    .getAllByRole("listitem")
    .map(({ textContent }) => textContent);
}

// The card of a value: its marks and its state.
function cardOf(element: HTMLElement) {
  const card = element.closest<HTMLElement>("[data-state]");
  expect(card, "the card of the value").not.toBeNull();

  return card!;
}

// The card of a read-only value, found by its term.
function sellerCard(label: string) {
  const term = screen
    .getAllByRole("term")
    .find((candidate) => candidate.textContent === label);
  expect(term, `the value "${label}"`).toBeDefined();

  return cardOf(term!);
}

// The customer's card, inside the group of its section.
function customerCard() {
  const card = fields.customer().querySelector<HTMLElement>("[data-state]");
  expect(card, "the card of the customer").not.toBeNull();

  return card!;
}

function marksOf(card: HTMLElement) {
  return ["Do documento", "Calculado", "Atenção", "Alterado"].filter(
    (mark) => within(card).queryByText(mark) !== null,
  );
}

function timeline() {
  return screen.queryByTestId("contract-timeline");
}

describe("contract proposal summary", () => {
  it("shows the Ipojuca number, customer, and counts to a seller", async () => {
    await showToSeller();

    expect(within(summary()).getByText("CF-2025-019")).toBeInTheDocument();
    expect(
      within(summary()).getByText("Construções Ipojuca S.A."),
    ).toBeInTheDocument();
    expect(counts()).toEqual(["Do documento 7", "Calculado 3", "Atenção 2"]);
  });

  it("keeps the notices in the summary", async () => {
    await showToSeller();

    expect(
      within(summary()).getByText("Confira os valores. Nada foi salvo."),
    ).toBeInTheDocument();
    expect(
      within(summary()).getByText(
        "Somente o gerente comercial pode cadastrar este contrato.",
      ),
    ).toBeInTheDocument();
  });

  it("shows no customer name while one must be chosen", async () => {
    await showToSeller(twoOptions);

    expect(summary()).not.toHaveTextContent("Construções");
    expect(counts()).toEqual(["Do documento 6", "Calculado 3", "Atenção 3"]);
  });

  it("shows no Alterado count for an unchanged form", async () => {
    await showContractForm();

    expect(counts()).toEqual(["Do documento 7", "Calculado 3", "Atenção 2"]);
  });

  it("counts the changed notice days and the chosen customer", async () => {
    const { actor } = await showContractForm(twoOptions);

    await retype(actor, fields.noticeDays(), "20");
    await actor.click(
      within(fields.customer()).getByRole("radio", {
        name: /Construções Sobral/,
      }),
    );

    expect(counts()).toEqual([
      "Do documento 6",
      "Calculado 3",
      "Atenção 3",
      "Alterado 2",
    ]);
  });

  it("follows the number typed in the form", async () => {
    const { actor } = await showContractForm();

    await retype(actor, fields.number(), "CF-2026-900");

    expect(within(summary()).getByText("CF-2026-900")).toBeInTheDocument();
  });

  it("reads Não informado for a blank number and shows the chosen customer", async () => {
    const { actor } = await showContractForm(twoOptions);

    await retype(actor, fields.number(), "");
    await actor.click(
      within(fields.customer()).getByRole("radio", {
        name: /Construções Sobral/,
      }),
    );

    expect(within(summary()).getByText("Não informado")).toBeInTheDocument();
    expect(
      within(summary()).getByText("Construções Sobral S.A."),
    ).toBeInTheDocument();
  });
});

describe("marks of each value", () => {
  it("marks the Ipojuca values for a seller", async () => {
    await showToSeller();

    expect(marksOf(sellerCard("Número do contrato"))).toEqual(["Do documento"]);
    expect(marksOf(sellerCard("Início da vigência"))).toEqual([
      "Calculado",
      "Atenção",
    ]);
    expect(marksOf(sellerCard("Fim da vigência"))).toEqual([
      "Calculado",
      "Atenção",
    ]);
    expect(marksOf(sellerCard("Data limite de aviso"))).toEqual(["Calculado"]);
    expect(sellerCard("Início da vigência")).toHaveAttribute(
      "data-state",
      "attention",
    );
    expect(sellerCard("Número do contrato")).toHaveAttribute(
      "data-state",
      "default",
    );
  });

  it("keeps the term and its definition together for a seller", async () => {
    await showToSeller();

    const term = screen
      .getAllByRole("term")
      .find((candidate) => candidate.textContent === "Número do contrato")!;
    expect(term.nextElementSibling?.tagName).toBe("DD");
    expect(term.nextElementSibling?.firstElementChild).toHaveTextContent(
      /^CF-2025-019$/,
    );
  });

  it("marks the Ipojuca values in the manager's form", async () => {
    await showContractForm();

    expect(marksOf(cardOf(fields.number()))).toEqual(["Do documento"]);
    expect(marksOf(cardOf(fields.startDate()))).toEqual([
      "Calculado",
      "Atenção",
    ]);
    expect(cardOf(fields.endDate())).toHaveAttribute("data-state", "attention");
    expect(marksOf(customerCard())).toEqual(["Do documento"]);
  });

  it("marks a customer to choose as needing attention", async () => {
    await showContractForm(twoOptions);

    expect(marksOf(customerCard())).toEqual(["Atenção"]);
  });

  it("marks a changed value", async () => {
    const { actor } = await showContractForm();

    await retype(actor, fields.noticeDays(), "20");

    expect(marksOf(cardOf(fields.noticeDays()))).toEqual([
      "Do documento",
      "Alterado",
    ]);
    expect(cardOf(fields.noticeDays())).toHaveAttribute(
      "data-state",
      "changed",
    );
  });

  it("leaves the marks out of the label and the description", async () => {
    await showContractForm();

    expect(fields.startDate()).toHaveAccessibleName("Início da vigência");
    expect(fields.startDate()).not.toHaveAccessibleDescription(
      /Calculado|Atenção|Do documento/,
    );
  });

  it("shows a value refused by the server in the error state", async () => {
    stubRegistration(problem(409));
    const { actor } = await showContractForm();

    await actor.click(fields.save());

    expect(
      await within(cardOf(fields.number())).findByText(
        "Já existe um contrato com este número. Confira a lista de contratos.",
      ),
    ).toBeInTheDocument();
    expect(cardOf(fields.number())).toHaveAttribute("data-state", "error");
  });
});

describe("proposal sections", () => {
  const TITLES = [
    "Dados do contrato",
    "Cliente",
    "Vigência e prazos",
    "Pagamento e volume",
  ];

  it("groups the seller's values into four sections with no number", async () => {
    await showToSeller();

    const titles = screen
      .getAllByRole("heading", { level: 3 })
      .map(({ textContent }) => textContent)
      .filter((title) => TITLES.includes(title!));
    expect(titles).toEqual(TITLES);
    for (const number of ["01", "02", "03", "04"]) {
      expect(screen.queryByText(number)).toBeNull();
    }
    const term = screen.getByRole("heading", { name: "Vigência e prazos" });
    expect(
      within(term.closest("section")!)
        .getAllByRole("term")
        .map(({ textContent }) => textContent),
    ).toEqual([
      "Início da vigência",
      "Fim da vigência",
      "Aviso prévio (dias)",
      "Data limite de aviso",
      "Renovação automática",
      "Contrato com termo aditivo",
    ]);
  });

  it("puts the manager's values in their sections, in form order", async () => {
    await showContractForm();

    const term = screen
      .getByRole("heading", { name: "Vigência e prazos" })
      .closest("section")!;
    expect(within(term).getByRole("textbox", { name: "Fim da vigência" }));
    const payment = screen
      .getByRole("heading", { name: "Pagamento e volume" })
      .closest("section")!;
    expect(
      within(payment).getByRole("textbox", {
        name: "Volume mínimo mensal (R$)",
      }),
    ).toBeInTheDocument();
    expect(fields.customer()).toHaveAccessibleName("Cliente");
    const data = screen.getByRole("heading", { name: "Dados do contrato" });
    expect(
      data.compareDocumentPosition(fields.customer()) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });
});

describe("long document texts", () => {
  it("shortens a long renewal clause for a seller, with ver completo", async () => {
    const actor = await showToSeller(withRenewal(LONG_RENEWAL));

    const toggle = screen.getByRole("button", { name: "ver completo" });
    const texts = document.getElementById(
      toggle.getAttribute("aria-controls")!,
    )!;
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(texts).toHaveClass("line-clamp-2");
    expect(texts).toHaveTextContent(LONG_RENEWAL);

    await actor.click(toggle);

    expect(toggle).toHaveAccessibleName("ver menos");
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(texts).not.toHaveClass("line-clamp-2");
  });

  it("keeps the whole clause in the checkbox's description", async () => {
    await showContractForm(withRenewal(LONG_RENEWAL));

    expect(fields.autoRenew()).toHaveAccessibleDescription(
      expect.stringContaining(LONG_RENEWAL),
    );
    expect(fields.autoRenew()).not.toHaveAccessibleDescription(/ver completo/);
    expect(
      screen.getByRole("button", { name: "ver completo" }),
    ).toHaveAttribute("aria-expanded", "false");
  });

  it("shows short texts whole, with no control", async () => {
    await showContractForm();

    expect(screen.queryByRole("button", { name: "ver completo" })).toBeNull();
  });
});

describe("term timeline", () => {
  it("shows the start, the deadline, and the end of the proposal", async () => {
    await showToSeller();

    // The drawing is hidden from assistive technology; the status is read.
    expect(timeline()!.firstElementChild).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    expect(timeline()!.textContent).toMatch(
      /10\/12\/2025.*24\/11\/2026.*09\/12\/2026/,
    );
  });

  it("shows only the start and the end once the end changes", async () => {
    const { actor } = await showContractForm();

    await retype(actor, fields.endDate(), "10/12/2026");

    expect(timeline()!.textContent).toMatch(/10\/12\/2025.*10\/12\/2026/);
    expect(timeline()).not.toHaveTextContent("24/11/2026");
  });

  it("is not shown without an end", async () => {
    await showToSeller(withProposed({ endDate: null }));

    expect(timeline()).toBeNull();
  });
});

describe("save outcomes on screen", () => {
  async function failSave(responder: () => Response) {
    stubRegistration(responder);
    const { actor } = await showContractForm();
    await actor.click(fields.save());

    return screen.findByRole("alert");
  }

  it.each([
    ["400 naming no field", problem(400)],
    ["401", problem(401)],
    ["403", problem(403)],
    ["500", problem(500)],
    ["no connection", () => HttpResponse.error()],
  ])("shows %s as an error notice", async (_, responder) => {
    expect(await failSave(responder)).toHaveAttribute("data-tone", "error");
  });

  it("shows an incomplete created answer as an attention notice", async () => {
    const alert = await failSave(() =>
      HttpResponse.json({ ...registeredIpojuca, number: 19 }, { status: 201 }),
    );

    expect(alert).toHaveAttribute("data-tone", "attention");
  });
});

describe("motion of the contract proposal", () => {
  it("brings the summary and the sections in the prototype's order, only when motion is allowed", async () => {
    await showContractForm();

    const parts = [
      summary(),
      ...[
        "Dados do contrato",
        "Cliente",
        "Vigência e prazos",
        "Pagamento e volume",
      ].map((title) =>
        screen
          .getAllByText(title)
          .find((element) => element.closest("[data-proposal-section]"))!
          .closest<HTMLElement>("[data-proposal-section]")!,
      ),
    ];

    // The summary first, then the type and the warnings, then the sections.
    const order = [0, 3, 4, 5, 6];

    parts.forEach((part, index) => {
      expect(part.className).toMatch(/(^|\s)motion-safe:animate-proposal-/);
      expect(part.className).not.toMatch(/(^|\s)animate-/);
      expect(part.style.getPropertyValue("--proposal-stagger-index")).toBe(
        String(order[index]),
      );
    });
  });
});

// Spec: contract proposal summary (code and CNPJ line, seller's notice).
describe("summary details", () => {
  it("shows the customer's code and CNPJ below its name", async () => {
    await showToSeller();

    expect(summary()).toHaveTextContent(
      "Construções Ipojuca S.A.código C0093 · CNPJ 39.098.671/0001-72",
    );
  });

  it("shows no code line while a customer must be chosen", async () => {
    await showToSeller(twoOptions);

    expect(summary()).not.toHaveTextContent("código");
  });
});

// Spec: marks of each value (a dot and a word, no outline and no fill).
describe("look of the marks", () => {
  it("draws each mark as a dot and its word, with no outline or fill", async () => {
    await showToSeller();

    const marks = [
      within(sellerCard("Número do contrato")).getByText("Do documento"),
      within(sellerCard("Início da vigência")).getByText("Calculado"),
      within(sellerCard("Início da vigência")).getByText("Atenção"),
    ];

    for (const mark of marks) {
      const chip = mark.closest<HTMLElement>("[data-mark]");
      expect(chip, mark.textContent!).not.toBeNull();
      expect(chip!.className).not.toMatch(/(^|\s)(border|bg-|rounded)/);
      expect(chip!.querySelector('[aria-hidden="true"]')).not.toBeNull();
    }
  });
});

// Spec: term timeline, status of the dates.
describe("status under the timeline", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  function onDay(year: number, month: number, day: number) {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(year, month - 1, day, 12));
  }

  it("reads Prazo de aviso vencido on 07/12/2026 for Ipojuca", async () => {
    onDay(2026, 12, 7);
    await showToSeller();

    expect(timeline()).toHaveTextContent(
      /Início\s*10\/12\/2025.*Aviso\s*24\/11\/2026.*Fim\s*09\/12\/2026.*Prazo de aviso vencido/,
    );
  });

  it("reads Em dia far from the deadline", async () => {
    onDay(2026, 10, 1);
    await showToSeller();

    expect(timeline()).toHaveTextContent("Em dia");
  });

  it("shows no status once the term changes", async () => {
    onDay(2026, 12, 7);
    const { actor } = await showContractForm();

    await retype(actor, fields.noticeDays(), "20");

    expect(timeline()).not.toHaveTextContent("Prazo de aviso vencido");
  });
});

// Spec: classification result, layout of a contract result.
describe("layout of a contract result", () => {
  it("puts the summary before the document type and folds the steps", async () => {
    await showToSeller();

    const type = screen.getByRole("heading", { name: "Tipo de documento" });
    expect(
      summary().compareDocumentPosition(type) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(screen.getByText("Read the document.")).not.toBeVisible();

    await userEvent.setup().click(screen.getByText("Passo a passo"));

    expect(screen.getByText("Read the document.")).toBeVisible();
  });

  it("keeps the proposal notice after the reason", async () => {
    await showToSeller();

    const reason = screen.getByText(
      "The document lists items and quantities to buy.",
    );
    const notice = screen.getByText(
      "Esta é uma proposta para você conferir. Nada foi salvo.",
    );
    expect(
      reason.compareDocumentPosition(notice) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  // Since the merge with the review workspace of develop: the panel's parts for
  // the other results stay out of a contract result.
  it("shows no Justificativa, no closing customer line, and the notes under Observações", async () => {
    await showToSeller();

    const panel = within(
      screen.getByRole("region", { name: "Proposta de triagem" }),
    );
    expect(panel.getByRole("heading", { name: HEADING })).toBeInTheDocument();
    expect(panel.queryByText("Justificativa")).toBeNull();
    expect(panel.queryByText(/^Cliente: /)).toBeNull();
    expect(panel.queryByText("Pontos de atenção")).toBeNull();
    const notes = panel.getByRole("heading", { name: "Observações" });
    expect(notes.parentElement).toHaveTextContent("Delivery date is missing.");
  });
});
