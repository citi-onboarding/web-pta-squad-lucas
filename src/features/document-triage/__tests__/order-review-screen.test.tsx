import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it } from "vitest";

import { server } from "@/shared/testing/msw/server";
import { apiUrl, createTestApiClient } from "@/shared/testing/test-api-client";
import { TestProviders } from "@/shared/testing/test-providers";

import { TriageScreen } from "../components/triage-screen";
import { contractProposals } from "./contract-fixtures";
import { customer, triageResult } from "./fixtures";
import {
  asWritten,
  candidate,
  customerCheck,
  item,
  line,
  orderProposal,
  proposal,
} from "./order-fixtures";

// Contract the Green must follow (names are the accessible names the tests use):
// - region "Rascunho do pedido" holding the whole review;
// - list "Linhas do documento": one listitem per line, starting with "Linha N",
//   with no nested listitem;
// - list "Itens do rascunho": one listitem per draft item;
// - list "Alertas" when there are alerts, plus the notices of the model;
// - group "Escolha o produto da linha N" with one radio per candidate;
// - checkbox "Confirmo a soma" in each item that needs a confirmation.

const TRIAGE_URL = apiUrl("api/v1/triage");
const REVIEW = "Rascunho do pedido";

const requests: string[] = [];
const record = ({ request }: { request: Request }) => {
  requests.push(`${request.method} ${request.url}`);
};

afterEach(() => {
  server.events.removeAllListeners();
  requests.length = 0;
});

function orderResult(
  orderProposalValue: unknown,
  overrides: Record<string, unknown> = {},
) {
  return { ...triageResult, orderProposal: orderProposalValue, ...overrides };
}

async function showResult(body: unknown) {
  server.use(http.post(TRIAGE_URL, () => HttpResponse.json(body as object)));
  render(
    <TestProviders>
      <TriageScreen
        onDraftOpened={() => undefined}
        apiClient={createTestApiClient()}
        onUnauthorized={() => undefined}
      />
    </TestProviders>,
  );
  await userEvent
    .setup()
    .upload(
      document.querySelector<HTMLInputElement>('input[type="file"]')!,
      new File(["%PDF-1.7 test"], "order.pdf", { type: "application/pdf" }),
    );
  await userEvent
    .setup()
    .click(screen.getByRole("button", { name: "Enviar para triagem" }));
  await screen.findByText(triageResult.reason);
  // Only what happens after the result counts as a request of the review.
  server.events.on("request:start", record);
}

const review = () => screen.getByRole("region", { name: REVIEW });
const lineList = () =>
  within(review()).getByRole("list", { name: "Linhas do documento" });
const lineAt = (number: number) =>
  within(lineList()).getAllByRole("listitem")[number - 1]!;
const itemList = () =>
  within(review()).getByRole("list", { name: "Itens do rascunho" });
const productGroup = (number: number) =>
  within(review()).getByRole("group", {
    name: `Escolha o produto da linha ${number}`,
  });
const user = () => userEvent.setup();

const customerOptions = [customer(1), customer(2)];
const choosingCustomer = {
  customer: { outcome: "needs_choice", match: null, options: customerOptions },
};

describe("draft review presence", () => {
  it("shows the draft review of an order with a proposal", async () => {
    await showResult(orderResult(orderProposal));

    expect(
      screen.getByRole("heading", { name: REVIEW, level: 3 }),
    ).toBeInTheDocument();
    expect(within(lineList()).getAllByRole("listitem")).toHaveLength(5);
  });

  it("shows no draft review for an order without a proposal", async () => {
    await showResult(orderResult(null));

    expect(screen.queryByRole("region", { name: REVIEW })).toBeNull();
    expect(screen.queryByText(REVIEW)).toBeNull();
  });

  it.each(["contract", "other"])(
    "shows no draft review for the classification %s",
    async (classification) => {
      await showResult(
        orderResult(orderProposal, {
          classification,
          // A contract answer carries its own proposal (S3-04).
          ...(classification === "contract"
            ? { contractProposal: contractProposals.ipojuca }
            : {}),
        }),
      );

      expect(screen.queryByText(REVIEW)).toBeNull();
    },
  );

  it("states that the agent only proposes and the ERP gets the order from the builder", async () => {
    await showResult(orderResult(orderProposal));

    expect(review()).toHaveTextContent("O agente apenas propõe.");
    expect(review()).toHaveTextContent("Nada foi salvo.");
    expect(review()).toHaveTextContent(
      "O pedido só é enviado ao ERP pela montagem.",
    );
  });
});

describe("draft review lines", () => {
  it.each([
    ["linked", "Ligado ao catálogo"],
    ["needs_choice", "Escolha o produto"],
    ["not_found", "Sem produto no catálogo"],
    ["inactive_product", "Produto inativo"],
    ["unit_mismatch", "Unidade diferente"],
    ["invalid_quantity", "Quantidade não lida"],
  ])("labels the status %s as %s", async (status, label) => {
    await showResult(
      orderResult(
        proposal({
          lines: [
            line({
              status: status as "linked",
              quantity: status === "linked" ? 10 : null,
            }),
          ],
        }),
      ),
    );

    expect(lineAt(1)).toHaveTextContent(label);
  });

  it("shows the product, unit, ERP price, and quantity of a linked line", async () => {
    await showResult(
      orderResult(
        proposal({
          lines: [
            line({
              asWritten: asWritten({ code: "P00014", excerpt: "50 UN P00014" }),
              quantity: 50,
              candidates: [
                candidate("P00014", {
                  description: "Disjuntor DIN monopolar 16A",
                  listPriceCents: 1890,
                }),
              ],
            }),
          ],
        }),
      ),
    );

    expect(lineAt(1)).toHaveTextContent("Linha 1");
    expect(lineAt(1)).toHaveTextContent("Ligado ao catálogo");
    expect(lineAt(1)).toHaveTextContent("P00014");
    expect(lineAt(1)).toHaveTextContent("Disjuntor DIN monopolar 16A");
    expect(lineAt(1)).toHaveTextContent("UN");
    expect(lineAt(1)).toHaveTextContent("R$ 18,90");
    expect(lineAt(1)).toHaveTextContent("Quantidade: 50");
  });

  it("shows the written reading and no proposed quantity for a line under review", async () => {
    await showResult(
      orderResult(
        proposal({
          lines: [
            line({
              asWritten: asWritten({ quantity: "30", unit: "metros" }),
              status: "unit_mismatch",
              quantity: null,
              candidates: [
                candidate("P00020", { unit: "RL", unitMatches: false }),
              ],
            }),
          ],
        }),
      ),
    );

    expect(lineAt(1)).toHaveTextContent("Unidade diferente");
    expect(lineAt(1)).toHaveTextContent("30 metros");
    expect(lineAt(1)).not.toHaveTextContent("Quantidade:");
  });

  it("shows the excerpt of the document as plain text", async () => {
    const markup = '<img src="x" onerror="alert(1)"> <b>bold</b>';

    await showResult(
      orderResult(
        proposal({
          lines: [line({ asWritten: asWritten({ excerpt: markup }) })],
        }),
      ),
    );

    expect(lineAt(1)).toHaveTextContent(markup);
    expect(review().querySelector("img")).toBeNull();
    expect(review().querySelector("b")).toBeNull();
  });
});

describe("alerts follow the customer", () => {
  const withAlerts = proposal({
    lines: [line()],
    customerChecks: [
      customerCheck("00000000-0000-4000-8000-000000000001", {
        overdueCount: 2,
        overdueTotalCents: 123450,
      }),
      customerCheck("00000000-0000-4000-8000-000000000002"),
    ],
    alerts: [
      {
        code: "overdue_receivables",
        customerId: "00000000-0000-4000-8000-000000000001",
        lineIndex: null,
      },
      { code: "price_differs", customerId: null, lineIndex: 0 },
    ],
  });

  it("shows the alerts of the confirmed customer", async () => {
    await showResult(
      orderResult({
        ...withAlerts,
        customerChecks: [withAlerts.customerChecks[0]!],
      }),
    );

    const alerts = within(review()).getByRole("list", { name: "Alertas" });

    expect(alerts).toHaveTextContent(
      "Títulos vencidos: 2, somando R$ 1.234,50.",
    );
    expect(alerts).toHaveTextContent("Linha 1: preço impresso");
  });

  it("asks for the customer choice and then follows it", async () => {
    await showResult(orderResult(withAlerts, choosingCustomer));

    expect(review()).toHaveTextContent(
      "Escolha o cliente para ver os alertas.",
    );
    expect(review()).not.toHaveTextContent("Títulos vencidos");
    expect(review()).not.toHaveTextContent("Nenhum alerta.");

    const customers = screen.getByRole("group", { name: "Escolha o cliente" });
    const [first, second] = within(customers).getAllByRole("radio");

    await user().click(second!);

    expect(review()).not.toHaveTextContent("Títulos vencidos");
    expect(review()).not.toHaveTextContent("Escolha o cliente para ver");
    expect(review()).toHaveTextContent("Linha 1: preço impresso");

    await user().click(first!);

    expect(review()).toHaveTextContent(
      "Títulos vencidos: 2, somando R$ 1.234,50.",
    );
  });

  it("says there is no alert when nothing is raised", async () => {
    await showResult(orderResult(proposal({ lines: [line()] })));

    expect(review()).toHaveTextContent("Nenhum alerta.");
  });
});

describe("choosing a product", () => {
  const choosing = proposal({
    lines: [
      line({
        status: "needs_choice",
        quantity: 10,
        candidates: [
          candidate("P00050"),
          candidate("P00051"),
          candidate("P00060", { active: false }),
        ],
      }),
    ],
  });

  it("offers the candidates in order with none chosen and the inactive one disabled", async () => {
    await showResult(orderResult(choosing));

    const radios = within(productGroup(1)).getAllByRole("radio");

    expect(radios).toHaveLength(3);
    radios.forEach((radio) => expect(radio).not.toBeChecked());
    expect(radios[0]).toHaveAccessibleName(expect.stringContaining("P00050"));
    expect(radios[0]).toHaveAccessibleName(expect.stringContaining("UN"));
    // Intl writes a no-break space after "R$".
    expect(radios[0]).toHaveAccessibleName(/R\$\s18,90/);
    expect(radios[1]).toHaveAccessibleName(expect.stringContaining("P00051"));
    expect(radios[2]).toHaveAccessibleName(expect.stringContaining("inativo"));
    expect(radios[2]).toBeDisabled();
    expect(radios[0]).toBeEnabled();
  });

  it("chooses a candidate by keyboard, puts it in the draft, and sends no request", async () => {
    await showResult(orderResult(choosing));

    const [, second] = within(productGroup(1)).getAllByRole("radio");

    second!.focus();
    await user().keyboard(" ");

    expect(second).toBeChecked();
    expect(within(itemList()).getAllByRole("listitem")).toHaveLength(1);
    expect(itemList()).toHaveTextContent("P00051");
    expect(itemList()).toHaveTextContent("10");
    expect(requests).toEqual([]);
  });

  it("makes no request while customers, products, and sums are chosen", async () => {
    await showResult(
      orderResult(
        proposal({
          lines: [
            line({ quantity: 20, candidates: [candidate("P00050")] }),
            line({
              status: "needs_choice",
              quantity: 5,
              candidates: [candidate("P00050"), candidate("P00052")],
            }),
          ],
          customerChecks: [
            customerCheck("00000000-0000-4000-8000-000000000001"),
            customerCheck("00000000-0000-4000-8000-000000000002"),
          ],
        }),
        choosingCustomer,
      ),
    );

    const customers = screen.getByRole("group", { name: "Escolha o cliente" });

    await user().click(within(customers).getAllByRole("radio")[0]!);
    await user().click(within(productGroup(2)).getAllByRole("radio")[0]!);
    await user().click(
      screen.getByRole("checkbox", { name: /Confirmo a soma/ }),
    );
    await user().click(within(productGroup(2)).getAllByRole("radio")[1]!);

    expect(requests).toEqual([]);
  });

  it("keeps a candidate with a different unit out of the draft", async () => {
    await showResult(
      orderResult(
        proposal({
          lines: [
            line({
              status: "needs_choice",
              quantity: 30,
              candidates: [
                candidate("P00020", { unit: "RL", unitMatches: false }),
                candidate("P00021", { unit: "M" }),
              ],
            }),
          ],
        }),
      ),
    );

    await user().click(within(productGroup(1)).getAllByRole("radio")[0]!);

    expect(lineAt(1)).toHaveTextContent("Unidade diferente");
    expect(within(itemList()).queryAllByRole("listitem")).toHaveLength(0);
  });

  it("keeps a chosen candidate out of the draft when the quantity was not read", async () => {
    await showResult(
      orderResult(
        proposal({
          lines: [
            line({
              asWritten: asWritten({ quantity: "dez" }),
              status: "needs_choice",
              quantity: null,
              candidates: [candidate("P00050"), candidate("P00051")],
            }),
          ],
        }),
      ),
    );

    await user().click(within(productGroup(1)).getAllByRole("radio")[0]!);

    expect(lineAt(1)).toHaveTextContent("Quantidade não lida");
    expect(within(itemList()).queryAllByRole("listitem")).toHaveLength(0);
  });
});

describe("repeated products", () => {
  it("shows the product once with the sum and an unchecked confirmation", async () => {
    await showResult(orderResult(orderProposal));

    const repeated = within(itemList())
      .getAllByRole("listitem")
      .filter((entry) => entry.textContent?.includes("P00047"));

    expect(repeated).toHaveLength(1);
    expect(repeated[0]).toHaveTextContent("Linhas 3 e 5: 60 + 40 = 100");
    expect(
      within(repeated[0]!).getByRole("checkbox", { name: /Confirmo a soma/ }),
    ).not.toBeChecked();
  });

  it("clears the confirmation when the choice that built the sum changes", async () => {
    await showResult(
      orderResult(
        proposal({
          lines: [
            line({ quantity: 20, candidates: [candidate("P00050")] }),
            line({
              status: "needs_choice",
              quantity: 5,
              candidates: [candidate("P00050"), candidate("P00052")],
            }),
          ],
          items: [item("P00050", 20, [0])],
        }),
      ),
    );

    await user().click(within(productGroup(2)).getAllByRole("radio")[0]!);
    await user().click(
      screen.getByRole("checkbox", { name: /Confirmo a soma/ }),
    );

    expect(
      screen.getByRole("checkbox", { name: /Confirmo a soma/ }),
    ).toBeChecked();
    expect(itemList()).toHaveTextContent("Linhas 1 e 2: 20 + 5 = 25");

    await user().click(within(productGroup(2)).getAllByRole("radio")[1]!);

    expect(
      screen.queryByRole("checkbox", { name: /Confirmo a soma/ }),
    ).toBeNull();
    expect(itemList()).not.toHaveTextContent("Linhas 1 e 2");
  });
});

describe("empty draft", () => {
  it("says no item is linked when no line is in the draft", async () => {
    await showResult(
      orderResult(
        proposal({
          lines: [
            line({ status: "not_found", quantity: null, candidates: [] }),
          ],
        }),
      ),
    );

    expect(review()).toHaveTextContent("Nenhum item ligado ao catálogo.");
  });

  it("does not say it when an item is in the draft", async () => {
    await showResult(orderResult(orderProposal));

    expect(review()).not.toHaveTextContent("Nenhum item ligado ao catálogo.");
  });
});
