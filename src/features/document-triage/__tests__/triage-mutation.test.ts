import { describe, expect, it, vi } from "vitest";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { triageMutationOptions } from "../queries/triage-mutation";
import { triageResult } from "./fixtures";

function options(request = vi.fn()) {
  return triageMutationOptions({ request } as unknown as ApiClient);
}

describe("triageMutationOptions", () => {
  it("sends the chosen file through the injected client", async () => {
    const request = vi.fn().mockResolvedValue(triageResult);
    const file = new File(["%PDF-1.7 test"], "order.pdf", {
      type: "application/pdf",
    });

    await options(request).mutationFn?.(file, {} as never);

    expect(request).toHaveBeenCalledWith("api/v1/triage", expect.any(Object));
    const body = request.mock.calls[0]![1].body as FormData;
    expect(body.get("file")).toBe(file);
  });

  it("never retries a triage", () => {
    expect(options().retry).toBe(false);
  });

  it("does not keep the result in the cache", () => {
    expect(options().gcTime).toBe(0);
  });

  it("keeps working while the browser is offline", () => {
    expect(options().networkMode).toBe("always");
  });
});
