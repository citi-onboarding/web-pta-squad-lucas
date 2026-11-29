import { describe, expect, it, vi } from "vitest";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { syncStatusQueryOptions } from "../queries/sync-status-query";

describe("syncStatusQueryOptions", () => {
  it("uses a stable key, the injected client, and a 60-second refresh", async () => {
    const request = vi.fn().mockResolvedValue({ running: false });
    const options = syncStatusQueryOptions({ request } as unknown as ApiClient);

    expect(options.queryKey).toEqual(["erp-sync", "status"]);
    expect(options.refetchInterval).toBe(60_000);
    await options.queryFn?.({} as never);
    expect(request).toHaveBeenCalledWith(
      "api/v1/sync/status",
      expect.any(Object),
    );
  });
});
