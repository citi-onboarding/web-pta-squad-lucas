import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { ApiContractError, ApiError } from "@/shared/lib/api/errors";
import { server } from "@/shared/testing/msw/server";
import { apiUrl, createTestApiClient } from "@/shared/testing/test-api-client";

import { getLoadReport, LOAD_REPORT_PATH } from "../api/get-load-report";
import { emptyReport, makeReport, makeTitlesFile, RUN_ID } from "./fixtures";

const REPORT_URL = apiUrl("api/v1/historical-load/report");

function handleReport(respond: () => Response) {
  const requests: Request[] = [];

  server.use(
    http.get(REPORT_URL, ({ request }) => {
      requests.push(request.clone());

      return respond();
    }),
  );

  return requests;
}

describe("getLoadReport", () => {
  it("requests a relative path", () => {
    expect(LOAD_REPORT_PATH).toBe("api/v1/historical-load/report");
  });

  it("One request: a GET without query string and without Authorization header", async () => {
    const requests = handleReport(() => HttpResponse.json(makeReport()));

    await expect(getLoadReport(createTestApiClient())).resolves.toMatchObject({
      run: { runId: RUN_ID },
      files: [
        { sourceFile: "Clientes - Comercial.xlsx" },
        { sourceFile: "Pedidos 2025-2026 - Comercial.xlsx" },
        { sourceFile: "titulos.csv", readCount: 8313 },
      ],
    });
    expect(requests).toHaveLength(1);
    expect(requests[0]?.method).toBe("GET");
    expect(new URL(requests[0]!.url).search).toBe("");
    expect(requests[0]?.headers.get("Authorization")).toBeNull();
  });

  it("returns the report without a run", async () => {
    handleReport(() => HttpResponse.json(emptyReport));

    await expect(getLoadReport(createTestApiClient())).resolves.toEqual(
      emptyReport,
    );
  });

  it("fails with ApiContractError on a negative count", async () => {
    handleReport(() =>
      HttpResponse.json(makeReport([makeTitlesFile({ pendingCount: -1 })])),
    );

    await expect(getLoadReport(createTestApiClient())).rejects.toBeInstanceOf(
      ApiContractError,
    );
  });

  it.each([401, 403, 500])(
    "fails with ApiError carrying status %i",
    async (status) => {
      handleReport(() => new HttpResponse(null, { status }));

      await expect(getLoadReport(createTestApiClient())).rejects.toMatchObject({
        name: ApiError.name,
        status,
      });
    },
  );
});
