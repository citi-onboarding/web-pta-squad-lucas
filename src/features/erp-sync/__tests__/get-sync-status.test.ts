import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { ApiContractError, ApiError } from "@/shared/lib/api/errors";
import { server } from "@/shared/testing/msw/server";
import { apiUrl, createTestApiClient } from "@/shared/testing/test-api-client";

import { getSyncStatus } from "../api/get-sync-status";

const STATUS_URL = apiUrl("api/v1/sync/status");

describe("getSyncStatus", () => {
  it("requests the open status endpoint without credentials", async () => {
    let authorization: string | null = "unset";

    server.use(
      http.get(STATUS_URL, ({ request }) => {
        authorization = request.headers.get("authorization");
        return HttpResponse.json({
          lastSuccessfulSyncAt: "2026-11-27T17:05:00.000Z",
          running: false,
          erpAvailable: true,
        });
      }),
    );

    await expect(getSyncStatus(createTestApiClient())).resolves.toEqual({
      lastSuccessfulSyncAt: Date.parse("2026-11-27T17:05:00Z"),
      running: false,
      erpAvailable: true,
    });
    expect(authorization).toBeNull();
  });

  it("fails with ApiError on a server error", async () => {
    server.use(
      http.get(STATUS_URL, () => new HttpResponse(null, { status: 500 })),
    );

    await expect(getSyncStatus(createTestApiClient())).rejects.toBeInstanceOf(
      ApiError,
    );
  });

  it("fails with ApiContractError when the timestamp has no offset", async () => {
    server.use(
      http.get(STATUS_URL, () =>
        HttpResponse.json({
          lastSuccessfulSyncAt: "2026-11-27T17:05:00",
          running: false,
          erpAvailable: true,
        }),
      ),
    );

    await expect(getSyncStatus(createTestApiClient())).rejects.toBeInstanceOf(
      ApiContractError,
    );
  });
});
