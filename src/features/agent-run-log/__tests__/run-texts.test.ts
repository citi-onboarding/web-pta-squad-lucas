import { describe, expect, it } from "vitest";

import { formatDate, formatTime } from "../lib/format-date-time";
import { formatDuration } from "../lib/format-duration";
import { formatTokens, getTokenLines } from "../lib/format-tokens";
import {
  getDocumentTypeLabel,
  getResultLabel,
  getResultTone,
} from "../lib/run-labels";
import { results } from "./fixtures";

describe("Durations", () => {
  it.each([
    [-5, "0 ms"],
    [0, "0 ms"],
    [34, "34 ms"],
    [999, "999 ms"],
    [1000, "1 s"],
    [1500, "2 s"],
    [59499, "59 s"],
    [59500, "1 min"],
    [60000, "1 min"],
    [75000, "1 min 15 s"],
  ])("%i ms reads %s", (milliseconds, text) => {
    expect(formatDuration(milliseconds)).toBe(text);
  });
});

// Vitest runs in America/Maceio (see vite.config.ts).
describe("Date and time lines", () => {
  it("gives the date and the time of the viewer's time zone apart", () => {
    const startedAt = Date.parse("2026-12-08T15:55:17.125Z");

    expect(formatDate(startedAt)).toBe("08/12/2026");
    expect(formatTime(startedAt)).toBe("12:55");
  });

  it("writes midnight as 00:00", () => {
    expect(formatTime(Date.parse("2026-12-08T03:00:00Z"))).toBe("00:00");
  });
});

describe("Token texts", () => {
  it("gives one line for the input and one for the output", () => {
    expect(getTokenLines(3700, 450)).toEqual(["3.700 entrada", "450 saída"]);
    expect(getTokenLines(0, 1234567)).toEqual(["0 entrada", "1.234.567 saída"]);
  });

  it("joins the two lines for a card", () => {
    expect(formatTokens(3700, 450)).toBe("3.700 entrada · 450 saída");
  });
});

describe("Document types", () => {
  it.each([
    ["order", "Pedido"],
    ["contract", "Contrato"],
    ["other", "Outro documento"],
    [null, "—"],
  ] as const)("%s reads %s", (documentType, label) => {
    expect(getDocumentTypeLabel(documentType)).toBe(label);
  });
});

describe("Result labels and tone", () => {
  it.each(results)("%s reads %s with the tone %s", (result, label, tone) => {
    expect(getResultLabel(result)).toBe(label);
    expect(getResultTone(result)).toBe(tone);
  });
});
