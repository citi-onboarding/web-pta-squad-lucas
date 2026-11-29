import { describe, expect, it } from "vitest";

import { syncStatusSchema } from "../types/sync-status";

const valid = {
  lastSuccessfulSyncAt: "2026-11-27T17:05:00.000Z",
  running: false,
  erpAvailable: true,
};

describe("syncStatusSchema", () => {
  it("parses the sync timestamp as an absolute instant", () => {
    expect(syncStatusSchema.parse(valid)).toEqual({
      lastSuccessfulSyncAt: Date.parse("2026-11-27T17:05:00Z"),
      running: false,
      erpAvailable: true,
    });
  });

  it("accepts a numeric time-zone offset", () => {
    const parsed = syncStatusSchema.parse({
      ...valid,
      lastSuccessfulSyncAt: "2026-11-27T14:05:00-03:00",
    });

    expect(parsed.lastSuccessfulSyncAt).toBe(
      Date.parse("2026-11-27T17:05:00Z"),
    );
  });

  it("accepts null timestamp and null availability", () => {
    expect(
      syncStatusSchema.parse({
        lastSuccessfulSyncAt: null,
        running: true,
        erpAvailable: null,
      }),
    ).toEqual({
      lastSuccessfulSyncAt: null,
      running: true,
      erpAvailable: null,
    });
  });

  it("rejects a timestamp without Z or an offset", () => {
    const result = syncStatusSchema.safeParse({
      ...valid,
      lastSuccessfulSyncAt: "2026-11-27T17:05:00",
    });

    expect(result.success).toBe(false);
  });

  it("rejects a missing field", () => {
    expect(
      syncStatusSchema.safeParse({ lastSuccessfulSyncAt: null, running: false })
        .success,
    ).toBe(false);
  });
});
