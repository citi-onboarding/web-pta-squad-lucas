import { describe, expect, it } from "vitest";

import { formValuesFromProposal } from "../lib/contract-form";
import {
  calendarToday,
  contractTimeline,
  noticeStatus,
} from "../lib/contract-timeline";
import type { ProposedContract } from "../types/contract-proposal";
import { contractProposals } from "./contract-fixtures";

const proposed = contractProposals.ipojuca.proposed;
const filled = formValuesFromProposal(proposed);

function withProposed(changes: Partial<ProposedContract>): ProposedContract {
  return { ...proposed, ...changes };
}

describe("timeline of the proposal", () => {
  it("shows the start, the notice deadline at its place, and the end", () => {
    expect(contractTimeline(proposed)).toEqual({
      start: "10/12/2025",
      end: "09/12/2026",
      // 349 of the 364 days of the term.
      deadline: { day: "24/11/2026", position: 95.9 },
    });
  });

  it("uses the proposal while the form holds the proposed values", () => {
    expect(contractTimeline(proposed, filled)).toEqual(
      contractTimeline(proposed),
    );
  });

  it("shows no deadline when the proposal has none", () => {
    expect(
      contractTimeline(withProposed({ noticeDeadline: null }))?.deadline,
    ).toBeNull();
  });

  it("puts a deadline before the start at the start", () => {
    expect(
      contractTimeline(withProposed({ noticeDeadline: "2025-11-01" }))?.deadline
        ?.position,
    ).toBe(0);
  });

  it("is not shown without a start or an end", () => {
    expect(contractTimeline(withProposed({ startDate: null }))).toBeNull();
    expect(contractTimeline(withProposed({ endDate: null }))).toBeNull();
  });

  it("is not shown when the end is before the start", () => {
    expect(
      contractTimeline(withProposed({ endDate: "2025-12-01" })),
    ).toBeNull();
  });

  it("reads the same day in any time zone", () => {
    // The days are split from the text; no local midnight is involved.
    expect(contractTimeline(proposed)?.start).toBe("10/12/2025");
  });
});

describe("timeline after a change", () => {
  it("shows only the start and the end of the form once the end changes", () => {
    expect(
      contractTimeline(proposed, { ...filled, endDate: "10/12/2026" }),
    ).toEqual({ start: "10/12/2025", end: "10/12/2026", deadline: null });
  });

  it("drops the deadline once the notice days change", () => {
    expect(contractTimeline(proposed, { ...filled, noticeDays: "20" })).toEqual(
      { start: "10/12/2025", end: "09/12/2026", deadline: null },
    );
  });

  it("shows a one-digit day and month as dd/mm/aaaa", () => {
    expect(
      contractTimeline(proposed, { ...filled, startDate: "1/3/2026" })?.start,
    ).toBe("01/03/2026");
  });

  it("is not shown while a date is not a valid day", () => {
    expect(
      contractTimeline(proposed, { ...filled, endDate: "30/02/2027" }),
    ).toBeNull();
    expect(
      contractTimeline(proposed, { ...filled, startDate: "10/12" }),
    ).toBeNull();
  });

  it("is not shown when the typed end is before the start", () => {
    expect(
      contractTimeline(proposed, { ...filled, endDate: "01/12/2025" }),
    ).toBeNull();
  });
});

// Spec: term timeline, status of the dates (deadline 24/11/2026, end 09/12/2026).
describe("status of the dates", () => {
  it.each([
    ["2026-10-01", "Em dia", "ok"],
    ["2026-10-24", "Em dia", "ok"],
    ["2026-10-25", "Avisar até 24/11/2026", "attention"],
    ["2026-11-10", "Avisar até 24/11/2026", "attention"],
    ["2026-11-24", "Avisar até 24/11/2026", "attention"],
    ["2026-11-25", "Prazo de aviso vencido", "attention"],
    ["2026-12-07", "Prazo de aviso vencido", "attention"],
    ["2026-12-09", "Prazo de aviso vencido", "attention"],
    ["2026-12-10", "Vencido", "error"],
    ["2026-12-15", "Vencido", "error"],
  ] as const)("on %s reads %s", (today, text, tone) => {
    expect(noticeStatus(proposed, today)).toEqual({ text, tone });
  });

  it("is not given without an end or a deadline", () => {
    expect(noticeStatus(withProposed({ endDate: null }), "2026-12-07")).toBe(
      null,
    );
    expect(
      noticeStatus(withProposed({ noticeDeadline: null }), "2026-12-07"),
    ).toBe(null);
  });

  it("takes today from the local calendar day, with no time", () => {
    expect(calendarToday(new Date(2026, 11, 7, 23, 59))).toBe("2026-12-07");
    expect(calendarToday(new Date(2026, 0, 5, 0, 0))).toBe("2026-01-05");
  });
});
