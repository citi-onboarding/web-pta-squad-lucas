import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  columns,
  emptyHistory,
  makeHistory,
  makeRun,
  makeRuns,
  results,
} from "./fixtures";
import {
  cellsOf,
  historyRegion,
  historyTable,
  onlyRun,
  renderLoaded,
  runRows,
  toolNames,
} from "./screen-harness";

const showRun = (overrides: Record<string, unknown> = {}) =>
  renderLoaded(makeHistory([makeRun(overrides)]));

describe("Run history table", () => {
  it("heads the section and names the table", async () => {
    await showRun();

    expect(
      within(historyRegion()).getByRole("heading", {
        level: 2,
        name: "Histórico de execuções",
      }),
    ).toBeInTheDocument();
    expect(historyRegion()).toContainElement(historyTable());
  });

  it("Table semantics", async () => {
    await showRun();

    expect(
      within(historyTable())
        .getAllByRole("columnheader")
        .map((header) => header.textContent),
    ).toEqual(columns);
    expect(cellsOf(runRows()[0]!)).toHaveLength(8);
  });

  it("A successful run", async () => {
    await showRun();
    const run = onlyRun();

    const date = within(run.date).getByText("08/12/2026");
    const time = within(run.date).getByText("12:55");
    expect(date).not.toBe(time);
    expect(date.compareDocumentPosition(time)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(run.result).toHaveTextContent(/^Concluída$/);
    expect(run.document).toHaveTextContent(/^Contrato$/);
    expect(run.cost).toHaveTextContent(/^US\$ 0,01785$/);
    expect(run.duration).toHaveTextContent(/^34 ms$/);

    const input = within(run.tokens).getByText("3.700 entrada");
    const output = within(run.tokens).getByText("450 saída");
    expect(input.compareDocumentPosition(output)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(toolNames(run.called)).toEqual(["find_customer"]);
    expect(toolNames(run.refused)).toEqual(['"drop_all"']);
  });

  it("A failed run without a document type", async () => {
    await showRun({
      documentType: null,
      result: "timeout",
      durationMs: 60000,
      toolsCalled: [],
      toolsRefused: [],
      estimatedCostMicrocents: null,
    });
    const run = onlyRun();

    expect(run.document).toHaveTextContent(/^—$/);
    expect(run.result).toHaveTextContent(/^Tempo esgotado$/);
    expect(run.duration).toHaveTextContent(/^1 min$/);
    expect(run.called).toHaveTextContent(/^Nenhuma$/);
    expect(run.refused).toHaveTextContent(/^Nenhuma$/);
    expect(toolNames(run.called)).toEqual([]);
    expect(toolNames(run.refused)).toEqual([]);
    expect(run.cost).toHaveTextContent(/^—$/);
  });

  it.each(results.filter(([result]) => result !== "success"))(
    "shows no document for a %s run without one",
    async (result) => {
      await showRun({ result, documentType: null });

      expect(onlyRun().document).toHaveTextContent(/^—$/);
    },
  );

  it("Newest first, as received", async () => {
    // Deliberately not sorted: the screen keeps the order of the response.
    await renderLoaded(
      makeHistory(
        [
          "2026-12-07T10:00:00Z",
          "2026-12-09T10:00:00Z",
          "2026-12-08T10:00:00Z",
        ].map((startedAt, index) => makeRun({ id: String(index), startedAt })),
      ),
    );

    expect(runRows().map((row) => cellsOf(row)[0]!.textContent)).toEqual([
      expect.stringContaining("07/12/2026"),
      expect.stringContaining("09/12/2026"),
      expect.stringContaining("08/12/2026"),
    ]);
  });

  it("Durations", async () => {
    await renderLoaded(
      makeHistory(
        [999, 1500, 59499, 60000, 75000, -5].map((durationMs, index) =>
          makeRun({ id: String(index), durationMs }),
        ),
      ),
    );

    expect(runRows().map((row) => cellsOf(row)[4]!.textContent)).toEqual([
      "999 ms",
      "2 s",
      "59 s",
      "1 min",
      "1 min 15 s",
      "0 ms",
    ]);
  });

  it("Repeated tool calls", async () => {
    const toolsCalled = ["find_customer", "list_receivables", "find_customer"];
    await showRun({ toolsCalled });

    expect(toolNames(onlyRun().called)).toEqual(toolsCalled);
  });

  it("Zero and no cost", async () => {
    await renderLoaded(
      makeHistory([
        makeRun({ id: "free", estimatedCostMicrocents: 0 }),
        makeRun({ id: "unknown", estimatedCostMicrocents: null }),
      ]),
    );

    expect(runRows().map((row) => cellsOf(row)[3]!.textContent)).toEqual([
      "US$ 0,00",
      "—",
    ]);
  });

  it.each([
    [1, "1 execução registrada."],
    [12, "12 execuções registradas."],
    [50, "Mostrando as 50 execuções mais recentes."],
  ])("Count of listed runs: %i", async (count, text) => {
    await renderLoaded(makeHistory(makeRuns(count)));

    expect(within(historyRegion()).getByText(text)).toBeInTheDocument();
  });

  it("Count of listed runs: 0", async () => {
    await renderLoaded(emptyHistory);

    expect(
      within(historyRegion()).getByText("0 execuções registradas."),
    ).toBeInTheDocument();
  });
});

describe("Result labels and tone", () => {
  const everyResult = makeHistory(
    results.map(([result]) => makeRun({ id: result, result })),
  );

  it("Every result has its label and tone", async () => {
    await renderLoaded(everyResult);

    expect(
      runRows().map((row) => {
        const label = cellsOf(row)[1]!.querySelector("[data-tone]");

        return [label?.textContent, label?.getAttribute("data-tone")];
      }),
    ).toEqual(results.map(([, label, tone]) => [label, tone]));
  });

  it("No status marker besides the words", async () => {
    await renderLoaded(everyResult);

    runRows().forEach((row, index) => {
      const cell = cellsOf(row)[1]!;

      expect(cell.textContent).toBe(results[index]![1]);
      expect(cell.querySelector("svg, img, [aria-hidden='true']")).toBeNull();
    });
  });
});

describe("Tool names are plain text", () => {
  it("Markup in a refused name", async () => {
    const markup = "<img src=x onerror=alert(1)>";
    await showRun({ toolsRefused: [markup] });

    expect(toolNames(onlyRun().refused)).toEqual([`"${markup}"`]);
    expect(historyTable().querySelector("img")).toBeNull();
  });

  it("shows markup in a called name as text too", async () => {
    await showRun({ toolsCalled: ["<b>find</b>"] });

    expect(toolNames(onlyRun().called)).toEqual(["<b>find</b>"]);
    expect(historyTable().querySelector("b")).toBeNull();
  });

  it("Address in a refused name", async () => {
    await showRun({ toolsRefused: ["javascript:alert(1)"] });

    expect(toolNames(onlyRun().refused)).toEqual(['"javascript:alert(1)"']);
    expect(within(historyTable()).queryByRole("link")).toBeNull();
  });

  it("Empty refused name", async () => {
    await showRun({ toolsRefused: ["", "drop_all"] });

    expect(toolNames(onlyRun().refused)).toEqual(['""', '"drop_all"']);
  });

  // A direction control character inside a name must not reorder the cell.
  it("isolates the direction of each name", async () => {
    await showRun({
      toolsCalled: ["find_customer"],
      toolsRefused: ["drop_all"],
    });
    const run = onlyRun();

    for (const cell of [run.called, run.refused]) {
      expect(cell.querySelector("bdi")).not.toBeNull();
    }
  });
});

describe("History adapts to the available width", () => {
  // The switch itself is CSS (see the Playwright test). Here: one DOM, with the
  // column name that a card shows before each of its six values.
  it("Narrow window: each value of a card follows its column name", async () => {
    await showRun();
    const row = runRows()[0]!;
    const labels = [...row.querySelectorAll("[aria-hidden='true']")].filter(
      (element) => columns.includes(element.textContent ?? ""),
    );

    expect(labels.map((label) => label.textContent)).toEqual(columns.slice(2));
    labels.forEach((label, index) => {
      expect(label.nextElementSibling).toBe(cellsOf(row)[index + 2]);
    });
    expect(screen.getAllByRole("table")).toHaveLength(1);
  });
});
