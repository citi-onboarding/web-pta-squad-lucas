import { describe, expect, it, vi } from "vitest";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { agentRunsQueryOptions } from "../queries/agent-runs-query";

const options = (request = vi.fn()) =>
  agentRunsQueryOptions({ request } as unknown as ApiClient);

describe("agentRunsQueryOptions", () => {
  it("uses a key without any input, because no limit is sent", () => {
    expect(options().queryKey).toEqual(["agent-run-log", "runs"]);
  });

  it("does not retry and does not keep the runs after the screen closes", () => {
    expect(options().retry).toBe(false);
    expect(options().gcTime).toBe(0);
  });

  it("No automatic refresh: it has no refetch interval", () => {
    expect(options().refetchInterval ?? false).toBe(false);
  });

  it("requests the runs with the injected client and no parameter", async () => {
    const request = vi.fn().mockResolvedValue(undefined);

    await options(request).queryFn?.({} as never);

    expect(request).toHaveBeenCalledTimes(1);
    expect(request.mock.calls[0]?.[0]).toBe("api/v1/triage/runs");
    expect(request.mock.calls[0]?.[1]).not.toHaveProperty("params");
  });
});
