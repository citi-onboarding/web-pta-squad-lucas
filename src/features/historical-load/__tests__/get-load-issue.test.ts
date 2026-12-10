// Change s3-10-web-history-load-report, requirement "Problem detail with the
// original row and reason" and design D2/D3: the detail of one problem.
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiContractError, ApiError } from "@/shared/lib/api/errors";
import { server } from "@/shared/testing/msw/server";
import { apiUrl, createTestApiClient } from "@/shared/testing/test-api-client";

import { getLoadIssue } from "../api/get-load-issue";
import { issueId, makeIssueDetail, RUN_ID } from "./fixtures";

const ID = issueId(415);
const ISSUE_URL = apiUrl(`api/v1/historical-load/issues/${ID}`);

function handleIssue(respond: () => Response) {
  const requests: Request[] = [];

  server.use(
    http.get(ISSUE_URL, ({ request }) => {
      requests.push(request.clone());

      return respond();
    }),
  );

  return requests;
}

describe("getLoadIssue", () => {
  it("requests the relative path of the problem with the injected client", async () => {
    const request = vi.fn().mockResolvedValue(makeIssueDetail());

    await getLoadIssue({ request } as unknown as ApiClient, ID);

    expect(request).toHaveBeenCalledTimes(1);
    expect(request.mock.calls[0]?.[0]).toBe(
      `api/v1/historical-load/issues/${ID}`,
    );
    expect(request.mock.calls[0]?.[1]).not.toHaveProperty("params");
  });

  it("One request: a GET without query string and without Authorization header", async () => {
    const requests = handleIssue(() => HttpResponse.json(makeIssueDetail()));

    await expect(getLoadIssue(createTestApiClient(), ID)).resolves.toEqual(
      makeIssueDetail(),
    );
    expect(requests).toHaveLength(1);
    expect(requests[0]?.method).toBe("GET");
    expect(new URL(requests[0]!.url).pathname).toMatch(
      new RegExp(`/api/v1/historical-load/issues/${ID}$`),
    );
    expect(new URL(requests[0]!.url).search).toBe("");
    expect(requests[0]?.headers.get("Authorization")).toBeNull();
  });

  it("keeps the columns of the original row in the order received", async () => {
    const row = {
      id_titulo: "894362",
      id_cliente: null,
      num_pedido: "40718",
      parcela: "1",
      valor: "1250.00",
    };
    handleIssue(() => HttpResponse.json(makeIssueDetail({ row })));

    const issue = await getLoadIssue(createTestApiClient(), ID);

    expect(Object.entries(issue.row ?? {})).toEqual(Object.entries(row));
  });

  it("returns a problem without original row", async () => {
    handleIssue(() => HttpResponse.json(makeIssueDetail({ row: null })));

    await expect(
      getLoadIssue(createTestApiClient(), ID),
    ).resolves.toMatchObject({ id: ID, runId: RUN_ID, row: null });
  });

  it.each([
    ["an unknown outcome", { outcome: "RESOLVED" }],
    ["a row number of zero", { rowNumber: 0 }],
    ["a row value that is a number", { row: { id_titulo: 894362 } }],
    ["a missing source file", { sourceFile: undefined }],
  ])(
    "fails with ApiContractError on a response outside the contract: %s",
    async (_, overrides) => {
      const requests = handleIssue(() =>
        HttpResponse.json(makeIssueDetail(overrides)),
      );

      await expect(
        getLoadIssue(createTestApiClient(), ID),
      ).rejects.toBeInstanceOf(ApiContractError);
      expect(requests).toHaveLength(1);
    },
  );

  it.each([404, 500])(
    "fails with ApiError carrying status %i",
    async (status) => {
      handleIssue(() => new HttpResponse(null, { status }));

      await expect(
        getLoadIssue(createTestApiClient(), ID),
      ).rejects.toMatchObject({ name: ApiError.name, status });
    },
  );
});
