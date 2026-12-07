import { describe, expect, it } from "vitest";

import { contractListSchema } from "../types/contract";
import { contracts } from "./fixtures";

describe("contractListSchema", () => {
  it("accepts the API payload and keeps its order", () => {
    const result = contractListSchema.parse(contracts);

    expect(result.map(({ id }) => id)).toEqual(contracts.map(({ id }) => id));
  });

  it.each([
    ["an unknown status code", { status: { kind: "SOMETHING_ELSE" } }],
    ["a date in the wrong format", { endDate: "30/11/2026" }],
    ["an impossible calendar date", { noticeDeadline: "2026-02-30" }],
    ["a date with a time", { endDate: "2026-11-30T00:00:00Z" }],
    ["a missing customer", { customer: undefined }],
    ["a text notice period", { noticeDays: "30" }],
  ])("rejects %s", (_name, change) => {
    const payload = [{ ...contracts[0], ...change }];

    expect(contractListSchema.safeParse(payload).success).toBe(false);
  });
});
