import { describe, expect, it } from "vitest";

import { LONG_TEXTS_LENGTH, hasLongTexts } from "../lib/long-texts";
import { contractProposals } from "./contract-fixtures";

const { asWritten } = contractProposals.ipojuca;

describe("long document texts", () => {
  it("shortens beyond 160 characters", () => {
    expect(LONG_TEXTS_LENGTH).toBe(160);
  });

  it("shortens a long renewal clause", () => {
    expect(
      hasLongTexts("autoRenew", { ...asWritten, renewal: "a".repeat(300) }),
    ).toBe(true);
  });

  it("keeps the Ipojuca texts whole", () => {
    for (const value of [
      "number",
      "customer",
      "startDate",
      "endDate",
      "noticeDays",
      "autoRenew",
      "paymentTerms",
      "minVolumeCents",
    ] as const) {
      expect(hasLongTexts(value, asWritten), value).toBe(false);
    }
  });

  it("adds up the texts of one value, a missing one as written on screen", () => {
    // "não informado" (13) and 148 characters make 161.
    expect(
      hasLongTexts("startDate", {
        ...asWritten,
        start: null,
        signingDate: "s".repeat(148),
      }),
    ).toBe(true);
    expect(
      hasLongTexts("startDate", {
        ...asWritten,
        start: null,
        signingDate: "s".repeat(147),
      }),
    ).toBe(false);
  });

  it("never shortens a value without document texts", () => {
    expect(hasLongTexts("noticeDeadline", asWritten)).toBe(false);
    expect(hasLongTexts("hasAmendment", asWritten)).toBe(false);
  });
});
