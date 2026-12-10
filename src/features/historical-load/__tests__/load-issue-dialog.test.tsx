// Change s3-10-web-history-load-report, requirement "Problem detail with the
// original row and reason" (design D2 and D6), driven from the report screen.
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { server } from "@/shared/testing/msw/server";
import { apiUrl } from "@/shared/testing/test-api-client";

import { issueId, makeIssueDetail, makeReport } from "./fixtures";
import {
  analysis,
  chooseFile,
  openGroup as openGroupBody,
  renderLoaded,
} from "./screen-harness";

const ISSUE_URL = apiUrl("api/v1/historical-load/issues/:id");

const problemLabel = "Título sem cliente";
const chosenName = "Linha 415 · 894362";
const noRowText = "Linha original não registrada nesta carga.";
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
  valor: "1250.00",
};

const expectedPairs = [
  ["id_titulo", "894362"],
  ["id_cliente", "—"],
  ["num_pedido", "40718"],
  ["parcela", "1"],
  ["observacao", "—"],
  ["valor", "1250.00"],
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

// Chooses the file "Títulos" and opens its group "Título sem cliente"; the
// group is the body that lists the records.
async function openGroup() {
  await renderLoaded(makeReport());
  const user = userEvent.setup();

  await chooseFile(user, "Títulos");
  const group = await openGroupBody(user, analysis("Títulos"), problemLabel);

  return { user, group };
}

const problemButton = (group: HTMLElement, name: string) =>
  within(group).getByRole("button", { name });

async function choose(name = chosenName) {
  const { user, group } = await openGroup();
  await user.click(problemButton(group, name));
  const dialog = await screen.findByRole("dialog", { name: problemLabel });

  return { user, group, dialog };
}

// The value of a column: the `dd` grouped with its `dt` by a wrapper, or the
// one right after it.
function valueOf(term: Element) {
  const parent = term.parentElement;
  const definition =
    parent?.tagName === "DIV"
      ? parent.querySelector("dd")
      : term.nextElementSibling;

  return definition?.textContent ?? null;
}

// The column and value pairs of the dialog, from the first column of the row.
function rowPairs(dialog: HTMLElement) {
  const pairs = within(dialog)
    .queryAllByRole("term")
    .map((term) => [term.textContent, valueOf(term)]);
  const start = pairs.findIndex(([name]) => name === expectedPairs[0]![0]);

  return start === -1 ? [] : pairs.slice(start, start + expectedPairs.length);
}

describe("Problem detail with the original row and reason", () => {
  it("requests nothing before a problem is chosen", async () => {
    const requested = stubIssues();
    const { group } = await openGroup();

    expect(problemButton(group, chosenName)).toBeVisible();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(requested).toEqual([]);
  });

  it("Detail shows the row and the reason: one request, title, file, line, tag and every column in the order received", async () => {
    const requested = stubIssues();
    const { dialog } = await choose();

    expect(
      within(dialog).getByRole("heading", { name: problemLabel }),
    ).toBeInTheDocument();
    expect(await within(dialog).findByText("Linha original")).toBeVisible();
    expect(dialog).toHaveTextContent("titulos.csv");
    expect(dialog).toHaveTextContent(/\bLinha 415\b/);
    expect(within(dialog).getByText("Pendente")).toBeInTheDocument();
    expect(rowPairs(dialog)).toEqual(expectedPairs);
    expect(requested).toEqual([issueId(415)]);
  });

  it.each([
    ["no row", null],
    ["an empty row", {}],
  ])("Problem without original row: %s", async (_, emptyRow) => {
    stubIssues(() => HttpResponse.json(makeIssueDetail({ row: emptyRow })));
    const { dialog } = await choose();

    expect(await within(dialog).findByText(noRowText)).toBeInTheDocument();
    expect(rowPairs(dialog)).toEqual([]);
  });

  it("announces the loading of the detail as a status, with the title, file and line already shown", async () => {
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
    expect(dialog).toHaveTextContent("titulos.csv");
    expect(dialog).toHaveTextContent(/\bLinha 415\b/);

    answer(HttpResponse.json(makeIssueDetail({ row })));

    expect(await within(dialog).findByText("Linha original")).toBeVisible();
    expect(within(dialog).queryByRole("status")).toBeNull();
  });

  it("Session ended while the dialog opens: a 401 asks the application to check the session again", async () => {
    stubIssues(() => HttpResponse.json({ status: 401 }, { status: 401 }));
    const { onUnauthorized } = await renderLoaded(makeReport());
    const user = userEvent.setup();
    await chooseFile(user, "Títulos");
    const group = await openGroupBody(user, analysis("Títulos"), problemLabel);
    await user.click(problemButton(group, chosenName));

    await waitFor(() => expect(onUnauthorized).toHaveBeenCalledTimes(1));
  });

  it("Role changed during the session: a 403 says Você não tem acesso a esta página, with no retry", async () => {
    stubIssues(() => HttpResponse.json({ status: 403 }, { status: 403 }));
    const { onUnauthorized } = await renderLoaded(makeReport());
    const user = userEvent.setup();
    await chooseFile(user, "Títulos");
    const group = await openGroupBody(user, analysis("Títulos"), problemLabel);
    await user.click(problemButton(group, chosenName));
    const dialog = await screen.findByRole("dialog", { name: problemLabel });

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
    expect(within(dialog).queryByText("Linha original")).toBeNull();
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

    expect(await within(dialog).findByText("Linha original")).toBeVisible();
    expect(rowPairs(dialog)).toEqual(expectedPairs);
    expect(within(dialog).queryByText(failureText)).toBeNull();
    expect(requested).toEqual([issueId(415), issueId(415)]);
  });

  it("Focus returns: closing the dialog gives the focus back to the chosen problem", async () => {
    stubIssues();
    const { user, group, dialog } = await choose();
    await within(dialog).findByText("Linha original");

    await user.click(within(dialog).getByRole("button", { name: "Fechar" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(problemButton(group, chosenName)).toHaveFocus();
  });

  it("Escape closes the dialog and gives the focus back to the chosen problem", async () => {
    stubIssues();
    const { group, dialog } = await choose();
    await within(dialog).findByText("Linha original");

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
    await within(dialog).findByText("Linha original");
    await user.click(within(dialog).getByRole("button", { name: "Fechar" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

    await user.click(problemButton(group, "Linha 572 · 894519"));
    const second = await screen.findByRole("dialog", { name: problemLabel });

    await waitFor(() => expect(second).toHaveTextContent(/\bLinha 572\b/));
    expect(second).not.toHaveTextContent(/\bLinha 415\b/);
    expect(requested).toEqual([issueId(415), issueId(572)]);
  });
});
