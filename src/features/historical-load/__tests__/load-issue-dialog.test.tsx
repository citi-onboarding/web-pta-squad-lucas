// Change s3-10-web-history-load-report, requirement "Problem detail with the
// original row and reason" (design D2 and D6), driven from the report screen.
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { server } from "@/shared/testing/msw/server";
import { apiUrl } from "@/shared/testing/test-api-client";

import {
  issueId,
  makeGroup,
  makeIssue,
  makeIssueDetail,
  makeReport,
  makeUnknownFile,
} from "./fixtures";
import {
  analysis,
  chooseFile,
  openGroup as openGroupBody,
  renderLoaded,
} from "./screen-harness";

const ISSUE_URL = apiUrl("api/v1/historical-load/issues/:id");

const dialogTitle = "Detalhes da ocorrência";
const problemLabel = "Título sem cliente";
const chosenName = "Linha 415 · 894362";
const noRowText = "Linha original não registrada nesta carga.";
const rowHeading = "Dados da linha original";
const auditNote =
  "Valores originais do arquivo de origem, preservados para auditoria.";
const goneText = "Esta pendência não existe mais. Atualize a página.";
const failureText = "Não foi possível abrir a pendência.";

// Not in alphabetical order, so a sorted list fails. No integer-like names:
// JavaScript objects move those keys to the front.
const row = {
  id_titulo: "894362",
  id_cliente: null,
  num_pedido: "40718",
  parcela: "1",
  observacao: "",
  valor: "7017,28",
};

const expectedPairs = [
  ["id_titulo", "894362"],
  ["id_cliente", "—"],
  ["num_pedido", "40718"],
  ["parcela", "1"],
  ["observacao", "—"],
  ["valor", "7017,28"],
];

// Answers the detail of each problem and records the ids requested.
function stubIssues(
  respond: (id: string, attempt: number) => Response = () =>
    HttpResponse.json(makeIssueDetail({ row })),
) {
  const requested: string[] = [];

  server.use(
    http.get(ISSUE_URL, ({ params }) => {
      const id = String(params.id);
      requested.push(id);

      return respond(id, requested.filter((seen) => seen === id).length);
    }),
  );

  return requested;
}

type Target = {
  report?: ReturnType<typeof makeReport>;
  file?: string;
  group?: string;
  button?: string;
};

// Chooses a file and opens one of its groups; the group is the body that lists
// the records. By default: the file "Títulos" and its group "Título sem cliente".
async function openGroup({
  report = makeReport(),
  file = "Títulos",
  group = problemLabel,
}: Target = {}) {
  const view = await renderLoaded(report);
  const user = userEvent.setup();

  await chooseFile(user, file);
  const body = await openGroupBody(user, analysis(file), group);

  return { ...view, user, group: body };
}

const problemButton = (group: HTMLElement, name: string) =>
  within(group).getByRole("button", { name });

async function choose(target: Target = {}) {
  const { button = chosenName, ...rest } = target;
  const { user, group } = await openGroup(rest);
  await user.click(problemButton(group, button));
  const dialog = await screen.findByRole("dialog", { name: dialogTitle });

  return { user, group, dialog };
}

// The content of the dialog is shown once the original row has arrived.
const loaded = (dialog: HTMLElement) =>
  waitFor(() => expect(within(dialog).queryByRole("status")).toBeNull());

// The line below the main heading: file, line and outcome, as one text.
function metaLine(dialog: HTMLElement) {
  const heading = within(dialog).getByRole("heading", { level: 3 });

  return heading.nextElementSibling;
}

const metaText = (dialog: HTMLElement) =>
  metaLine(dialog)?.textContent?.replace(/\s+/g, " ").trim();

// The value of a term: the `dd` grouped with its `dt` by a wrapper, or the
// one right after it.
function valueOf(term: Element) {
  const parent = term.parentElement;
  const definition =
    parent?.tagName === "DIV"
      ? parent.querySelector("dd")
      : term.nextElementSibling;

  return definition?.textContent ?? null;
}

// The label and value pairs of the summary of the row.
const summaryPairs = (dialog: HTMLElement) =>
  within(dialog)
    .queryAllByRole("term")
    .map((term) => [term.textContent, valueOf(term)]);

// The column and value pairs of "Dados da linha original", in the order shown.
function rowPairs(dialog: HTMLElement) {
  const table = within(dialog).queryByRole("table");

  return table
    ? within(table)
        .getAllByRole("row")
        .slice(1)
        .map((tableRow) => [
          within(tableRow).getByRole("rowheader").textContent,
          within(tableRow).getByRole("cell").textContent,
        ])
    : [];
}

// A problem of another file, with the detail the API would return for it.
function stubDetail(overrides: Record<string, unknown>) {
  return stubIssues(() => HttpResponse.json(makeIssueDetail(overrides)));
}

describe("Problem detail with the original row and reason", () => {
  it("requests nothing before a problem is chosen", async () => {
    const requested = stubIssues();
    const { group } = await openGroup();

    expect(problemButton(group, chosenName)).toBeVisible();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(requested).toEqual([]);
  });

  it("Detail shows the row and the reason: one request, fixed title, main heading, line, summary and every column in the order received", async () => {
    const requested = stubIssues();
    const { dialog } = await choose();
    await within(dialog).findByRole("heading", { name: rowHeading });

    expect(
      within(dialog).getByRole("heading", { level: 2, name: dialogTitle }),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole("heading", { level: 3, name: problemLabel }),
    ).toBeInTheDocument();
    expect(metaText(dialog)).toBe("titulos.csv · Linha 415 · Pendente");
    expect(summaryPairs(dialog)).toEqual([
      ["Título", "894362"],
      ["Valor original", "7017,28"],
    ]);
    expect(rowPairs(dialog)).toEqual(expectedPairs);
    expect(within(dialog).getByText(auditNote)).toBeInTheDocument();
    expect(requested).toEqual([issueId(415)]);
  });

  it("keeps the fixed title whatever the problem", async () => {
    stubDetail({
      sourceFile: "titulos.csv",
      problemType: "discarded_duplicate_after_cleaning",
      row,
    });
    const { dialog } = await choose({
      group: "Linha repetida",
      button: "Linha 2001 · 896000",
    });

    expect(
      within(dialog).getByRole("heading", { level: 2, name: dialogTitle }),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole("heading", {
        level: 3,
        name: "Linha repetida",
      }),
    ).toBeInTheDocument();
    expect(metaText(dialog)).toBe("titulos.csv · Linha 2001 · Descartada");
  });

  it("shows the outcome of the line as plain text, with no pill", async () => {
    stubIssues();
    const { dialog } = await choose();
    const outcome = within(metaLine(dialog) as HTMLElement).getByText(
      "Pendente",
    );

    expect(outcome.textContent).toBe("Pendente");
    expect(outcome.className).not.toMatch(/\b(border|bg-|rounded)/);
  });

  it("Problem without outcome: the line ends at the row number", async () => {
    stubIssues();
    const { dialog } = await choose({
      report: makeReport([
        makeUnknownFile({
          sourceFile: "titulos.csv",
          issueGroups: [
            makeGroup({
              outcome: null,
              issues: [makeIssue({ id: issueId(12), rowNumber: 12 })],
            }),
          ],
        }),
      ]),
      file: "Títulos",
      button: "Linha 12 · 894362",
    });

    expect(metaText(dialog)).toBe("titulos.csv · Linha 12");
    expect(metaText(dialog)).not.toContain("·  ");
    expect(
      within(metaLine(dialog) as HTMLElement).queryByText(
        /Pendente|Descartada|Vale o ERP/,
      ),
    ).toBeNull();
  });

  it("Summary of an order row: number of the order and product, with the outcome Descartada", async () => {
    stubDetail({
      sourceFile: "Pedidos 2025-2026 - Comercial.xlsx",
      rowNumber: 15360,
      problemType: "discarded_noise_row",
      outcome: "DISCARDED",
      key: null,
      row: { "N\u00ba Pedido": "41241", Produto: "P00052", Quantidade: "3" },
    });
    const { dialog } = await choose({
      file: "Pedidos",
      group: "Linha vazia ou de total",
      button: "Linha 15360",
    });
    await within(dialog).findByRole("heading", { name: rowHeading });

    expect(metaText(dialog)).toBe(
      "Pedidos 2025-2026 - Comercial.xlsx · Linha 15360 · Descartada",
    );
    expect(summaryPairs(dialog)).toEqual([
      ["Número do pedido", "41241"],
      ["Produto", "P00052"],
    ]);
    expect(rowPairs(dialog)).toEqual([
      ["N\u00ba Pedido", "41241"],
      ["Produto", "P00052"],
      ["Quantidade", "3"],
    ]);
  });

  it("Summary of a customer row: company name and code, whatever the order of the columns", async () => {
    stubDetail({
      sourceFile: "Clientes - Comercial.xlsx",
      rowNumber: 8,
      problemType: "prospect_not_in_erp",
      key: "C041",
      row: { "Cód.": "C0098", "Razão Social": "Construtora Floresta ME" },
    });
    const { dialog } = await choose({
      file: "Clientes",
      group: "Prospect que não existe no ERP",
      button: "Linha 8 · C041",
    });
    await within(dialog).findByRole("heading", { name: rowHeading });

    expect(summaryPairs(dialog)).toEqual([
      ["Razão social", "Construtora Floresta ME"],
      ["Código do cliente", "C0098"],
    ]);
    expect(rowPairs(dialog)).toEqual([
      ["Cód.", "C0098"],
      ["Razão Social", "Construtora Floresta ME"],
    ]);
  });

  it.each([
    ["an empty value", { id_titulo: "894362", valor: "" }],
    ["a missing column", { id_titulo: "894362", id_cliente: null }],
  ])(
    "Summary leaves out what the row does not have: %s",
    async (_, partial) => {
      stubDetail({ row: partial });
      const { dialog } = await choose();
      await within(dialog).findByRole("heading", { name: rowHeading });

      expect(summaryPairs(dialog)).toEqual([["Título", "894362"]]);
      expect(within(dialog).queryByText("Valor original")).toBeNull();
    },
  );

  it("shows no summary when no field of the file has a value, and still lists the row", async () => {
    stubDetail({ row: { id_cliente: "C1", valor: "" } });
    const { dialog } = await choose();
    await within(dialog).findByRole("heading", { name: rowHeading });

    expect(summaryPairs(dialog)).toEqual([]);
    expect(rowPairs(dialog)).toEqual([
      ["id_cliente", "C1"],
      ["valor", "—"],
    ]);
  });

  it("No summary for an unknown file: the row is listed in full", async () => {
    stubDetail({
      sourceFile: "novos-clientes.csv",
      rowNumber: 3,
      key: "X1",
      row: { id_titulo: "1", valor: "2" },
    });
    const { dialog } = await choose({
      report: makeReport([
        makeUnknownFile({
          issueGroups: [
            makeGroup({
              issues: [
                makeIssue({ id: issueId(900), rowNumber: 3, key: "X1" }),
              ],
            }),
          ],
        }),
      ]),
      file: "novos-clientes.csv",
      button: "Linha 3 · X1",
    });
    await within(dialog).findByRole("heading", { name: rowHeading });

    expect(summaryPairs(dialog)).toEqual([]);
    expect(rowPairs(dialog)).toEqual([
      ["id_titulo", "1"],
      ["valor", "2"],
    ]);
  });

  it("lists the original row as a table of Campo de origem and Valor, with the audit note after it", async () => {
    stubIssues();
    const { dialog } = await choose();
    await within(dialog).findByRole("heading", { name: rowHeading });
    const table = within(dialog).getByRole("table");

    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((header) => header.textContent),
    ).toEqual(["Campo de origem", "Valor"]);
    expect(rowPairs(dialog)).toEqual(expectedPairs);
    expect(
      table.compareDocumentPosition(within(dialog).getByText(auditNote)),
    ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(
      within(dialog)
        .getByRole("heading", { name: rowHeading })
        .compareDocumentPosition(table),
    ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it.each([
    ["no row", null],
    ["an empty row", {}],
  ])("Problem without original row: %s", async (_, emptyRow) => {
    stubIssues(() => HttpResponse.json(makeIssueDetail({ row: emptyRow })));
    const { dialog } = await choose();

    expect(await within(dialog).findByText(noRowText)).toBeInTheDocument();
    expect(summaryPairs(dialog)).toEqual([]);
    expect(within(dialog).queryByRole("table")).toBeNull();
    expect(within(dialog).queryByText(rowHeading)).toBeNull();
    expect(within(dialog).queryByText(auditNote)).toBeNull();
  });

  it("announces the loading of the detail as a status, with the title, heading and line already shown", async () => {
    let answer: (response: Response) => void = () => undefined;
    stubIssues(
      () =>
        new Promise<Response>((resolve) => {
          answer = resolve;
        }) as unknown as Response,
    );
    const { dialog } = await choose();

    expect(within(dialog).getByRole("status")).toHaveTextContent(
      "Carregando a pendência…",
    );
    expect(
      within(dialog).getByRole("heading", { level: 3, name: problemLabel }),
    ).toBeInTheDocument();
    expect(metaText(dialog)).toBe("titulos.csv · Linha 415 · Pendente");

    answer(HttpResponse.json(makeIssueDetail({ row })));

    expect(
      await within(dialog).findByRole("heading", { name: rowHeading }),
    ).toBeVisible();
    expect(within(dialog).queryByRole("status")).toBeNull();
  });

  it("Session ended while the dialog opens: a 401 asks the application to check the session again", async () => {
    stubIssues(() => HttpResponse.json({ status: 401 }, { status: 401 }));
    const { user, group, onUnauthorized } = await openGroup();
    await user.click(problemButton(group, chosenName));

    await waitFor(() => expect(onUnauthorized).toHaveBeenCalledTimes(1));
  });

  it("Role changed during the session: a 403 says Você não tem acesso a esta página, with no retry", async () => {
    stubIssues(() => HttpResponse.json({ status: 403 }, { status: 403 }));
    const { user, group, onUnauthorized } = await openGroup();
    await user.click(problemButton(group, chosenName));
    const dialog = await screen.findByRole("dialog", { name: dialogTitle });

    expect(
      await within(dialog).findByText("Você não tem acesso a esta página"),
    ).toBeInTheDocument();
    expect(
      within(dialog).queryByRole("button", { name: "Tentar novamente" }),
    ).toBeNull();
    expect(within(dialog).queryByText(failureText)).toBeNull();
    await waitFor(() => expect(onUnauthorized).toHaveBeenCalledTimes(1));
  });

  it("Problem no longer exists: a 404 says so, with no retry", async () => {
    stubIssues(() => HttpResponse.json({ status: 404 }, { status: 404 }));
    const { dialog } = await choose();

    expect(await within(dialog).findByText(goneText)).toBeInTheDocument();
    expect(
      within(dialog).queryByRole("button", { name: "Tentar novamente" }),
    ).toBeNull();
    expect(within(dialog).queryByText(rowHeading)).toBeNull();
    expect(
      within(dialog).getByRole("heading", { level: 2, name: dialogTitle }),
    ).toBeInTheDocument();
  });

  it("Detail fails and is retried: a 500 offers Tentar novamente, which shows the original row", async () => {
    const requested = stubIssues((_, attempt) =>
      attempt === 1
        ? HttpResponse.json({ message: "SERVER DETAIL" }, { status: 500 })
        : HttpResponse.json(makeIssueDetail({ row })),
    );
    const { user, dialog } = await choose();

    expect(await within(dialog).findByText(failureText)).toBeInTheDocument();
    expect(screen.queryByText(/SERVER DETAIL/)).toBeNull();
    expect(requested).toHaveLength(1);

    await user.click(
      within(dialog).getByRole("button", { name: "Tentar novamente" }),
    );

    expect(
      await within(dialog).findByRole("heading", { name: rowHeading }),
    ).toBeVisible();
    expect(rowPairs(dialog)).toEqual(expectedPairs);
    expect(within(dialog).queryByText(failureText)).toBeNull();
    expect(requested).toEqual([issueId(415), issueId(415)]);
  });

  it("has a close button named Fechar detalhes in the header and a Fechar button at the foot", async () => {
    stubIssues();
    const { dialog } = await choose();
    await loaded(dialog);
    const heading = within(dialog).getByRole("heading", {
      level: 2,
      name: dialogTitle,
    });
    const headerClose = within(dialog).getByRole("button", {
      name: "Fechar detalhes",
    });

    expect(headerClose.parentElement).toBe(heading.parentElement);
    expect(
      within(dialog).getByRole("button", { name: "Fechar" }),
    ).toBeInTheDocument();
  });

  it.each([
    [
      "Fechar",
      (user: ReturnType<typeof userEvent.setup>, dialog: HTMLElement) =>
        user.click(within(dialog).getByRole("button", { name: "Fechar" })),
    ],
    [
      "Fechar detalhes",
      (user: ReturnType<typeof userEvent.setup>, dialog: HTMLElement) =>
        user.click(
          within(dialog).getByRole("button", { name: "Fechar detalhes" }),
        ),
    ],
  ])(
    "Focus returns: closing by %s gives the focus back to the chosen problem",
    async (_, close) => {
      stubIssues();
      const { user, group, dialog } = await choose();
      await within(dialog).findByRole("heading", { name: rowHeading });

      await close(user, dialog);

      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      expect(problemButton(group, chosenName)).toHaveFocus();
    },
  );

  it("Escape closes the dialog and gives the focus back to the chosen problem", async () => {
    stubIssues();
    const { group, dialog } = await choose();
    await within(dialog).findByRole("heading", { name: rowHeading });

    // Escape reaches a native dialog as its cancel event.
    const cancel = new Event("cancel", { cancelable: true });
    fireEvent(dialog, cancel);

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(cancel.defaultPrevented).toBe(true);
    expect(problemButton(group, chosenName)).toHaveFocus();
  });

  it("opening a second problem requests that problem", async () => {
    const requested = stubIssues((id) =>
      HttpResponse.json(
        id === issueId(572)
          ? makeIssueDetail({ id, rowNumber: 572, key: "894519", row })
          : makeIssueDetail({ row }),
      ),
    );
    const { user, group, dialog } = await choose();
    await within(dialog).findByRole("heading", { name: rowHeading });
    await user.click(within(dialog).getByRole("button", { name: "Fechar" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

    await user.click(problemButton(group, "Linha 572 · 894519"));
    const second = await screen.findByRole("dialog", { name: dialogTitle });

    await waitFor(() => expect(metaText(second)).toContain("Linha 572"));
    expect(metaText(second)).not.toContain("Linha 415");
    expect(requested).toEqual([issueId(415), issueId(572)]);
  });
});
