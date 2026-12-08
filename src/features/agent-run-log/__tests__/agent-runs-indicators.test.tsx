import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  costNote,
  emptyHistory,
  makeHistory,
  makeRun,
  makeRuns,
} from "./fixtures";
import { indicator, renderLoaded } from "./screen-harness";

const COST = "Custo médio por documento";
const COMPLETED = "Execuções concluídas";
const completedNote = "Das execuções exibidas abaixo.";

describe("Indicators above the history", () => {
  it("shows the two indicators in one block, the cost first, without icons", async () => {
    await renderLoaded(makeHistory());

    const terms = screen.getAllByRole("term");
    const block = terms[0]!.closest("dl")!;

    expect(terms.map((term) => term.textContent)).toEqual([COST, COMPLETED]);
    expect(terms[1]!.closest("dl")).toBe(block);
    expect(block.querySelector("svg")).toBeNull();
  });

  it("Average with a cost", async () => {
    await renderLoaded(makeHistory([makeRun()], 1785000));

    expect(indicator(COST)).toEqual(["US$ 0,01785", costNote]);
  });

  it("Average of zero", async () => {
    await renderLoaded(makeHistory([makeRun()], 0));

    expect(indicator(COST)[0]).toBe("US$ 0,00");
  });

  it("No cost calculated", async () => {
    await renderLoaded(
      makeHistory(
        [
          makeRun({ id: "a", estimatedCostMicrocents: null }),
          makeRun({ id: "b", estimatedCostMicrocents: null }),
        ],
        null,
      ),
    );

    expect(indicator(COST)).toEqual(["—", "Sem custo calculado"]);
  });

  it.each([
    { name: "Some runs completed", total: 8, completed: 2, text: "2 de 8" },
    { name: "No run completed", total: 3, completed: 0, text: "0 de 3" },
    { name: "Every run completed", total: 3, completed: 3, text: "3 de 3" },
    { name: "Fifty runs received", total: 50, completed: 47, text: "47 de 50" },
  ])("$name", async ({ total, completed, text }) => {
    await renderLoaded(makeHistory(makeRuns(total, completed)));

    expect(indicator(COMPLETED)).toEqual([text, completedNote]);
  });

  it("Empty history", async () => {
    await renderLoaded(emptyHistory);

    expect(indicator(COST)).toEqual(["—", "Sem custo calculado"]);
    expect(indicator(COMPLETED)).toEqual(["0 de 0", completedNote]);
  });

  it("The indicators are independent", async () => {
    await renderLoaded(makeHistory(makeRuns(3, 0), 1785000));

    expect(indicator(COST)[0]).toBe("US$ 0,01785");
    expect(indicator(COMPLETED)[0]).toBe("0 de 3");
  });
});
