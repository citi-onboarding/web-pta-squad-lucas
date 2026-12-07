import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { ApiError } from "@/shared/lib/api/errors";
import { server } from "@/shared/testing/msw/server";
import { apiUrl, createTestApiClient } from "@/shared/testing/test-api-client";

import { getSyncRuns } from "../api/get-sync-runs";

const RUNS_URL = apiUrl("api/v1/sync/runs");

describe("getSyncRuns", () => {
  it("sends the bearer token and no limit parameter", async () => {
    let authorization: string | null = null;
    let search = "unset";

    server.use(
      http.get(RUNS_URL, ({ request }) => {
        authorization = request.headers.get("authorization");
        search = new URL(request.url).search;
        return HttpResponse.json([]);
      }),
    );
    const client = createTestApiClient({
      getAuthHeaders: () => ({ Authorization: "Bearer abc123" }),
    });

    await expect(getSyncRuns(client)).resolves.toEqual([]);
    expect(authorization).toBe("Bearer abc123");
    expect(search).toBe("");
  });

  it("fails with ApiError carrying status 401 when the token is rejected", async () => {
    server.use(
      http.get(RUNS_URL, () => new HttpResponse(null, { status: 401 })),
    );

    await expect(getSyncRuns(createTestApiClient())).rejects.toMatchObject({
      name: ApiError.name,
      status: 401,
    });
  });
});
