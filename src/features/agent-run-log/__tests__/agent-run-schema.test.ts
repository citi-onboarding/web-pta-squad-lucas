import { describe, expect, it } from "vitest";

import { agentRunHistorySchema } from "../types/agent-run";
import { emptyHistory, makeHistory, makeRun } from "./fixtures";

const accepts = (body: unknown) =>
  agentRunHistorySchema.safeParse(body).success;

const withRun = (overrides: Record<string, unknown>) =>
  makeHistory([makeRun(overrides)]);

describe("agentRunHistorySchema accepts", () => {
  it("a response of the contract, reading the date as an instant", () => {
    const history = agentRunHistorySchema.parse(makeHistory());

    expect(history.averageCostPerDocumentMicrocents).toBe(1785000);
    expect(history.runs).toEqual([
      { ...makeRun(), startedAt: Date.parse("2026-12-08T15:55:17.125Z") },
    ]);
  });

  it("an empty history without an average", () => {
    expect(agentRunHistorySchema.parse(emptyHistory)).toEqual(emptyHistory);
  });

  it.each([
    ["a null document type", { documentType: null }],
    ["a null cost", { estimatedCostMicrocents: null }],
    ["a numeric time-zone offset", { startedAt: "2026-12-08T12:55:17-03:00" }],
    ["a negative duration", { durationMs: -5 }],
    ["an empty refused name", { toolsRefused: [""] }],
    ["a refused name of 64 characters", { toolsRefused: ["x".repeat(64)] }],
    ["64 characters outside the BMP", { toolsRefused: ["😀".repeat(64)] }],
  ])("%s", (_, overrides) => {
    expect(accepts(withRun(overrides))).toBe(true);
  });

  it("a field the contract does not name", () => {
    expect(accepts({ ...withRun({ model: "x" }), total: 1 })).toBe(true);
  });
});

describe("agentRunHistorySchema refuses", () => {
  it.each([
    ["Unknown result", { result: "cancelled" }],
    ["an unknown document type", { documentType: "invoice" }],
    ["Fractional cost", { estimatedCostMicrocents: 1.5 }],
    ["a negative cost", { estimatedCostMicrocents: -1 }],
    ["an unsafe integer", { estimatedCostMicrocents: 2 ** 53 }],
    ["Date without offset", { startedAt: "2026-12-08T15:55:17" }],
    ["fractional input tokens", { inputTokens: 1.5 }],
    ["negative output tokens", { outputTokens: -1 }],
    ["a fractional duration", { durationMs: 1.5 }],
    ["a tool list that is not a list", { toolsCalled: "find_customer" }],
    ["a tool name that is not a text", { toolsRefused: [1] }],
    ["Refused name too long", { toolsRefused: ["x".repeat(65)] }],
  ])("%s", (_, overrides) => {
    // The same run without the change is accepted.
    expect(accepts(makeHistory())).toBe(true);
    expect(accepts(withRun(overrides))).toBe(false);
  });

  it.each(Object.keys(makeRun()))("a run without %s", (field) => {
    const run: Record<string, unknown> = makeRun();
    delete run[field];

    expect(accepts(makeHistory())).toBe(true);
    expect(
      accepts({ averageCostPerDocumentMicrocents: null, runs: [run] }),
    ).toBe(false);
  });

  it.each([
    ["a fractional average", { averageCostPerDocumentMicrocents: 1.5 }],
    ["a negative average", { averageCostPerDocumentMicrocents: -1 }],
    ["a missing average", { averageCostPerDocumentMicrocents: undefined }],
    ["missing runs", { runs: undefined }],
  ])("%s", (_, overrides) => {
    expect(accepts(makeHistory())).toBe(true);
    expect(accepts({ ...makeHistory(), ...overrides })).toBe(false);
  });
});
