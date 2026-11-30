import { describe, expect, it } from "vitest";

import { statusText } from "../lib/status-text";

describe("statusText", () => {
  it.each([
    ["EXPIRED", "Vencido"],
    ["NOTICE_OVERDUE", "Prazo de aviso vencido"],
    ["NOTIFY_BY", "Avisar até 15/12/2026"],
    ["ON_TRACK", "Em dia"],
  ] as const)("shows the text for %s", (kind, text) => {
    expect(statusText({ status: { kind }, noticeDeadline: "2026-12-15" })).toBe(
      text,
    );
  });
});
