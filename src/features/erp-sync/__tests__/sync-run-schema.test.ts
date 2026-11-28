import { describe, expect, it } from "vitest";

import { syncRunListSchema, syncRunSchema } from "../types/sync-run";

const finished = {
  id: "run-1",
  kind: "AUTOMATIC",
  startedAt: "2026-11-27T17:05:00.000Z",
  finishedAt: "2026-11-27T17:06:00.000Z",
  result: "SUCCESS",
  recordsRead: 120,
  recordsChanged: 7,
  errorDetail: null,
};

describe("syncRunSchema", () => {
  it("parses a finished run and its instants", () => {
    expect(syncRunSchema.parse(finished)).toEqual({
      ...finished,
      startedAt: Date.parse("2026-11-27T17:05:00Z"),
      finishedAt: Date.parse("2026-11-27T17:06:00Z"),
    });
  });

  it("accepts a run in progress with null result and finish time", () => {
    const parsed = syncRunSchema.parse({
      ...finished,
      finishedAt: null,
      result: null,
    });

    expect(parsed.finishedAt).toBeNull();
    expect(parsed.result).toBeNull();
  });

  it.each(["SUCCESS", "PARTIAL", "FAILED", "RATE_LIMITED"])(
    "accepts the %s result",
    (result) => {
      expect(syncRunSchema.safeParse({ ...finished, result }).success).toBe(
        true,
      );
    },
  );

  it("rejects an unknown result", () => {
    expect(
      syncRunSchema.safeParse({ ...finished, result: "CANCELLED" }).success,
    ).toBe(false);
  });

  it("rejects an unknown kind", () => {
    expect(
      syncRunSchema.safeParse({ ...finished, kind: "SCHEDULED" }).success,
    ).toBe(false);
  });

  it("rejects a start time without Z or an offset", () => {
    expect(
      syncRunSchema.safeParse({
        ...finished,
        startedAt: "2026-11-27T17:05:00",
      }).success,
    ).toBe(false);
  });

  it("rejects negative record counts", () => {
    expect(
      syncRunSchema.safeParse({ ...finished, recordsRead: -1 }).success,
    ).toBe(false);
  });

  it("parses a list in the order received", () => {
    const list = syncRunListSchema.parse([
      { ...finished, id: "new" },
      { ...finished, id: "old" },
    ]);

    expect(list.map((run) => run.id)).toEqual(["new", "old"]);
  });
});
