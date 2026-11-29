import { describe, expect, it } from "vitest";

import {
  getCountsLabel,
  getKindLabel,
  getResultLabel,
  truncateErrorDetail,
} from "../lib/sync-run-labels";

describe("getKindLabel", () => {
  it("labels automatic and manual runs", () => {
    expect(getKindLabel("AUTOMATIC")).toBe("Automática");
    expect(getKindLabel("MANUAL")).toBe("Pedida por alguém");
  });
});

describe("getResultLabel", () => {
  it.each([
    ["SUCCESS", "OK"],
    ["PARTIAL", "Parcial"],
    ["FAILED", "Falhou · vai tentar de novo"],
    ["RATE_LIMITED", "Limite de consultas ao ERP atingido"],
    [null, "Em andamento"],
  ] as const)("labels %s as %s", (result, label) => {
    expect(getResultLabel(result)).toBe(label);
  });

  it("does not state or imply a waiting time for the rate limit", () => {
    expect(getResultLabel("RATE_LIMITED")).not.toMatch(
      /\d|segundo|minuto|hora|\bseg\b|\bmin\b/i,
    );
  });
});

describe("getCountsLabel", () => {
  it("shows records read and changed", () => {
    expect(getCountsLabel(120, 7)).toBe("120 lidos · 7 alterados");
  });
});

describe("truncateErrorDetail", () => {
  it("keeps short text unchanged", () => {
    expect(truncateErrorDetail("ERP timeout")).toBe("ERP timeout");
  });

  it("keeps text of exactly 200 characters", () => {
    expect(truncateErrorDetail("x".repeat(200))).toBe("x".repeat(200));
  });

  it("cuts by characters, never splitting an emoji at the cut", () => {
    const detail = `${"x".repeat(199)}😀${"y".repeat(10)}`;

    expect(truncateErrorDetail(detail)).toBe(`${"x".repeat(199)}😀…`);
  });

  it("keeps an emoji-only text of exactly 200 characters unchanged", () => {
    expect(truncateErrorDetail("😀".repeat(200))).toBe("😀".repeat(200));
  });

  it("cuts longer text to 200 characters and appends an ellipsis", () => {
    expect(truncateErrorDetail("x".repeat(500))).toBe(`${"x".repeat(200)}…`);
  });
});
