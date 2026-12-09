import { afterEach, describe, expect, it, vi } from "vitest";

import { apiUrl, createTestApiClient } from "@/shared/testing/test-api-client";

import { triageDocument } from "../api/triage-document";
import { triageResult } from "./fixtures";

const pdf = new File(["%PDF-1.7 test"], "order.pdf", {
  type: "application/pdf",
});

function answeringFetch(body: unknown) {
  return vi.fn<typeof fetch>(() => Promise.resolve(Response.json(body)));
}

// Never answers; fails only when the request signal is aborted.
function silentFetch() {
  return vi.fn<typeof fetch>(
    (_, init) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () =>
          reject(init.signal?.reason as Error),
        );
      }),
  );
}

describe("triageDocument", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("sends one POST to api/v1/triage and returns the result", async () => {
    const fetch = answeringFetch(triageResult);

    await expect(
      triageDocument(createTestApiClient({ fetch }), pdf),
    ).resolves.toEqual({ ...triageResult, orderProposal: null });

    expect(fetch).toHaveBeenCalledTimes(1);
    const [url, init] = fetch.mock.calls[0]!;
    expect(String(url)).toBe(apiUrl("api/v1/triage"));
    expect(init?.method).toBe("POST");
  });

  it("sends the file as the only part, named file", async () => {
    const fetch = answeringFetch(triageResult);

    await triageDocument(createTestApiClient({ fetch }), pdf);

    const body = fetch.mock.calls[0]![1]?.body;
    expect(body).toBeInstanceOf(FormData);
    expect([...(body as FormData).keys()]).toEqual(["file"]);
    expect((body as FormData).get("file")).toBe(pdf);
  });

  it("sets no Content-Type so that fetch adds the multipart boundary", async () => {
    const fetch = answeringFetch(triageResult);

    await triageDocument(createTestApiClient({ fetch }), pdf);

    const headers = new Headers(fetch.mock.calls[0]![1]?.headers);
    expect(headers.has("Content-Type")).toBe(false);
  });

  it("fails when the answer is outside the contract", async () => {
    const fetch = answeringFetch({ classification: "order" });

    await expect(
      triageDocument(createTestApiClient({ fetch }), pdf),
    ).rejects.toMatchObject({ name: "ApiContractError" });
  });

  it("waits 70 seconds before giving up and does not repeat", async () => {
    vi.useFakeTimers();
    const fetch = silentFetch();
    const failure = triageDocument(createTestApiClient({ fetch }), pdf).catch(
      (error: unknown) => error,
    );

    await vi.advanceTimersByTimeAsync(69_999);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch.mock.calls[0]![1]?.signal?.aborted).toBe(false);

    await vi.advanceTimersByTimeAsync(1);
    await expect(failure).resolves.toMatchObject({ name: "TimeoutError" });
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
