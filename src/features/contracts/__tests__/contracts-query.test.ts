import { describe, expect, it, vi } from "vitest";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { contractsQueryOptions } from "../queries/contracts-query";

describe("contractsQueryOptions", () => {
  it("uses a stable key, the injected client and keeps working offline", async () => {
    const request = vi.fn().mockResolvedValue([]);
    const options = contractsQueryOptions({ request } as unknown as ApiClient);

    expect(options.queryKey).toEqual(["contracts"]);
    expect(options.networkMode).toBe("always");
    await options.queryFn?.({} as never);
    expect(request).toHaveBeenCalledWith(
      "api/v1/contracts",
      expect.any(Object),
    );
  });
});
