import { describe, expect, it } from "vitest";

import { formatCompletedRuns, getCountNote } from "../lib/run-counts";
import { makeRuns } from "./fixtures";

type Runs = Parameters<typeof formatCompletedRuns>[0];

const runs = (count: number, completed: number) =>
  makeRuns(count, completed) as unknown as Runs;

describe("Count of listed runs", () => {
  it.each([
    [0, "0 execuções registradas."],
    [1, "1 execução registrada."],
    [2, "2 execuções registradas."],
    [12, "12 execuções registradas."],
    [49, "49 execuções registradas."],
    [50, "Mostrando as 50 execuções mais recentes."],
    [51, "Mostrando as 51 execuções mais recentes."],
  ])("%i runs read %s", (count, text) => {
    expect(getCountNote(count)).toBe(text);
  });
});

describe("Completed runs", () => {
  it.each([
    { name: "Some runs completed", total: 8, completed: 2, text: "2 de 8" },
    { name: "No run completed", total: 3, completed: 0, text: "0 de 3" },
    { name: "Every run completed", total: 3, completed: 3, text: "3 de 3" },
    { name: "Empty history", total: 0, completed: 0, text: "0 de 0" },
    { name: "Fifty runs received", total: 50, completed: 47, text: "47 de 50" },
  ])("$name: $text", ({ total, completed, text }) => {
    expect(formatCompletedRuns(runs(total, completed))).toBe(text);
  });
});
