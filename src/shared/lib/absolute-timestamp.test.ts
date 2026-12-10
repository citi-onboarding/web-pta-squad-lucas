import { describe, expect, it } from "vitest";

import { absoluteTimestampSchema } from "./absolute-timestamp";

describe("absoluteTimestampSchema", () => {
  it.each([
    ["2026-12-09T21:05:00.000Z", Date.UTC(2026, 11, 9, 21, 5)],
    ["2026-12-09T18:05:00-03:00", Date.UTC(2026, 11, 9, 21, 5)],
  ])("reads %s as an instant", (value, expected) => {
    expect(absoluteTimestampSchema.parse(value)).toBe(expected);
  });

  it.each([
    ["no offset", "2026-12-09T21:05:00"],
    ["a date only", "2026-12-09"],
    ["an impossible date", "2026-02-30T10:00:00Z"],
    ["text", "ontem"],
  ])("refuses %s with one readable issue", (_, value) => {
    const result = absoluteTimestampSchema.safeParse(value);

    expect(result.success).toBe(false);
    expect(result.error?.issues).toEqual([
      expect.objectContaining({
        code: "custom",
        message: "Expected a date-time with Z or a numeric time-zone offset.",
      }),
    ]);
  });

  it("refuses a value that is not a string", () => {
    expect(absoluteTimestampSchema.safeParse(1_765_314_300_000).success).toBe(
      false,
    );
  });
});
