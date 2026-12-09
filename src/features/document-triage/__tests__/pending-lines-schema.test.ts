import { describe, expect, it } from "vitest";

import { pendingLinesStateSchema } from "../types/triage";
import { openablePendingLines } from "./order-fixtures";

// The state the builder reads from the navigation is untrusted (design D4).
describe("pendingLinesStateSchema", () => {
  it("accepts the pending lines carried by the navigation", () => {
    const state = { pendingLines: openablePendingLines };

    expect(pendingLinesStateSchema.parse(state)).toEqual(state);
  });

  it("accepts an empty list", () => {
    expect(
      pendingLinesStateSchema.safeParse({ pendingLines: [] }).success,
    ).toBe(true);
  });

  it.each([
    ["no state", null],
    ["no pending lines", {}],
    [
      "a status outside the list",
      { pendingLines: [{ ...openablePendingLines[0], status: "linked" }] },
    ],
    [
      "a line number below 1",
      { pendingLines: [{ ...openablePendingLines[0], lineNumber: 0 }] },
    ],
    [
      "a text that is not a string",
      { pendingLines: [{ ...openablePendingLines[0], excerpt: 7 }] },
    ],
  ])("rejects %s", (_, value) => {
    expect(pendingLinesStateSchema.safeParse(value).success).toBe(false);
  });
});
