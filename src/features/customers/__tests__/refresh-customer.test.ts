// Change s3-09-web-customer-refresh, requirement "Refresh the customer from the
// ERP" and design D2.
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiContractError, ApiError } from "@/shared/lib/api/errors";
import { server } from "@/shared/testing/msw/server";
import { apiUrl, createTestApiClient } from "@/shared/testing/test-api-client";

import { refreshCustomer, REFRESH_TIMEOUT_MS } from "../api/refresh-customer";

const id = "00000000-0000-4000-8000-000000000001";

const card = {
  id,
  erpId: "C0001",
  name: "Construtora Maracatu Ltda",
  cnpj: "61636375000137",
  city: "Recife",
  state: "PE",
  segment: "Construção",
  status: "ACTIVE",
  seller: null,
  erpSellerName: null,
  credit: {
    limitCents: 1_000_000,
    openCents: 100_000,
    overdueCents: 0,
    availableCents: 900_000,
  },
  overdueReceivables: [],
  newOrder: { allowed: true, reason: null },
  risk: null,
  erpRefreshedAt: "2026-12-10T16:00:00.000Z",
};

function handleRefresh(
  respond: () => Response = () => HttpResponse.json(card),
) {
  const sent: {
    method: string;
    path: string;
    body: string;
    headers: Headers;
  }[] = [];

  server.use(
    http.post(apiUrl("api/v1/customers/:id/refresh"), async ({ request }) => {
      sent.push({
        method: request.method,
        path: new URL(request.url).pathname,
        body: await request.text(),
        headers: request.headers,
      });

      return respond();
    }),
  );

  return sent;
}

describe("refreshCustomer", () => {
  it("sends a POST with no body to the refresh address of the customer", async () => {
    const sent = handleRefresh();

    await refreshCustomer(createTestApiClient(), id);

    expect(sent).toHaveLength(1);
    expect(sent[0]?.method).toBe("POST");
    expect(sent[0]?.path).toBe(`/api/v1/customers/${id}/refresh`);
    expect(sent[0]?.body).toBe("");
    expect(sent[0]?.headers.has("Content-Type")).toBe(false);
    expect(sent[0]?.headers.has("Authorization")).toBe(false);
  });

  it("encodes the identifier, so it cannot change the address", async () => {
    const request = vi.fn().mockResolvedValue(undefined);

    await refreshCustomer({ request } as unknown as ApiClient, "a/../b?x=1");

    expect(request.mock.calls[0]?.[0]).toBe(
      "api/v1/customers/a%2F..%2Fb%3Fx%3D1/refresh",
    );
  });

  it("waits at least 4 minutes for the answer, not the default 10 seconds", async () => {
    const request = vi.fn().mockResolvedValue(undefined);

    await refreshCustomer({ request } as unknown as ApiClient, id);

    expect(REFRESH_TIMEOUT_MS).toBeGreaterThanOrEqual(240_000);
    expect(request.mock.calls[0]?.[1]).toMatchObject({
      method: "POST",
      timeoutMs: REFRESH_TIMEOUT_MS,
    });
    expect(request.mock.calls[0]?.[1]).not.toHaveProperty("body");
  });

  it("returns the card of the answer with its new reading time", async () => {
    handleRefresh();

    const refreshed = await refreshCustomer(createTestApiClient(), id);

    expect(refreshed.credit.availableCents).toBe(900_000);
    expect(refreshed.erpRefreshedAt).toBe("2026-12-10T16:00:00.000Z");
  });

  it("accepts a null reading time", async () => {
    handleRefresh(() => HttpResponse.json({ ...card, erpRefreshedAt: null }));

    const refreshed = await refreshCustomer(createTestApiClient(), id);

    expect(refreshed.erpRefreshedAt).toBeNull();
  });

  it("refuses an answer without erpRefreshedAt as outside the contract", async () => {
    const withoutField: Record<string, unknown> = { ...card };
    delete withoutField.erpRefreshedAt;
    handleRefresh(() => HttpResponse.json(withoutField));

    await expect(
      refreshCustomer(createTestApiClient(), id),
    ).rejects.toBeInstanceOf(ApiContractError);
  });

  it.each([400, 401, 403, 404, 500, 502, 503])(
    "rejects with the status %i",
    async (status) => {
      handleRefresh(() => HttpResponse.json({ status }, { status }));

      const failure = await refreshCustomer(createTestApiClient(), id).catch(
        (error: unknown) => error,
      );

      expect(failure).toBeInstanceOf(ApiError);
      expect((failure as ApiError).status).toBe(status);
    },
  );
});
