import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { ApiContractError, ApiError } from "@/shared/lib/api/errors";
import { server } from "@/shared/testing/msw/server";
import { apiUrl, createTestApiClient } from "@/shared/testing/test-api-client";

import { getAgentRuns } from "../api/get-agent-runs";
import { makeHistory, makeRun } from "./fixtures";

const RUNS_URL = apiUrl("api/v1/triage/runs");

describe("getAgentRuns", () => {
  it("One request without limit: no query string and no Authorization header", async () => {
    const requests: Request[] = [];
    server.use(
      http.get(RUNS_URL, ({ request }) => {
        requests.push(request.clone());
        return HttpResponse.json(makeHistory());
      }),
    );

    await expect(getAgentRuns(createTestApiClient())).resolves.toMatchObject({
      averageCostPerDocumentMicrocents: 1785000,
      runs: [{ id: "run-1" }],
    });
    expect(requests).toHaveLength(1);
    expect(requests[0]?.method).toBe("GET");
    expect(new URL(requests[0]!.url).search).toBe("");
    expect(requests[0]?.headers.get("Authorization")).toBeNull();
  });

  it("fails with ApiContractError on a response outside the contract", async () => {
    server.use(
      http.get(RUNS_URL, () =>
        HttpResponse.json(makeHistory([makeRun({ result: "cancelled" })])),
      ),
    );

    await expect(getAgentRuns(createTestApiClient())).rejects.toBeInstanceOf(
      ApiContractError,
    );
  });

  it.each([401, 403])(
    "fails with ApiError carrying status %i",
    async (status) => {
      server.use(http.get(RUNS_URL, () => new HttpResponse(null, { status })));

      await expect(getAgentRuns(createTestApiClient())).rejects.toMatchObject({
        name: ApiError.name,
        status,
      });
    },
  );
});
