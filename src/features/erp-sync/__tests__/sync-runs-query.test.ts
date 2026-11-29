import { describe, expect, it, vi } from "vitest";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { syncRunsQueryOptions } from "../queries/sync-runs-query";
import type { SyncRun } from "../types/sync-run";

function run(result: SyncRun["result"]): SyncRun {
  return {
    id: "run",
    kind: "AUTOMATIC",
    startedAt: 0,
    finishedAt: null,
    result,
    recordsRead: 0,
    recordsChanged: 0,
    errorDetail: null,
  };
}

function refetchIntervalFor(data: SyncRun[] | undefined) {
  const options = syncRunsQueryOptions({
    request: vi.fn(),
  } as unknown as ApiClient);
  const refetchInterval = options.refetchInterval as unknown as (
    query: unknown,
  ) => number | false;

  return refetchInterval({ state: { data } });
}

describe("syncRunsQueryOptions", () => {
  it("uses a stable key without the token, no retry, and the injected client", async () => {
    const request = vi.fn().mockResolvedValue([]);
    const options = syncRunsQueryOptions({ request } as unknown as ApiClient);

    expect(options.queryKey).toEqual(["erp-sync", "runs"]);
    expect(options.retry).toBe(false);
    expect(options.gcTime).toBe(0);
    await options.queryFn?.({} as never);
    expect(request).toHaveBeenCalledWith(
      "api/v1/sync/runs",
      expect.any(Object),
    );
  });

  it("refreshes every 10 seconds while a run is in progress", () => {
    expect(refetchIntervalFor([run("SUCCESS"), run(null)])).toBe(10_000);
  });

  it("does not poll when every run has finished", () => {
    expect(refetchIntervalFor([run("SUCCESS"), run("FAILED")])).toBe(false);
  });

  it("does not poll before any data arrives", () => {
    expect(refetchIntervalFor(undefined)).toBe(false);
  });
});
