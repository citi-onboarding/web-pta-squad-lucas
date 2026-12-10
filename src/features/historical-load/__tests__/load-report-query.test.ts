import { QueryClientProvider, useQuery } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { createElement } from "react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";
import { apiUrl, createTestApiClient } from "@/shared/testing/test-api-client";

import { loadReportQueryOptions } from "../queries/load-report-query";
import { makeReport } from "./fixtures";

const options = (request = vi.fn()) =>
  loadReportQueryOptions({ request } as unknown as ApiClient);

describe("loadReportQueryOptions", () => {
  it("uses a stable key without any input, because the session is a cookie", () => {
    expect(options().queryKey).toEqual(["historical-load", "report"]);
  });

  it("No automatic refresh: never stale, no interval, no refetch on focus or reconnect", () => {
    const query = options();

    expect(query.staleTime).toBe(Infinity);
    expect(query.refetchInterval ?? false).toBe(false);
    expect(query.refetchOnWindowFocus).toBe(false);
    expect(query.refetchOnReconnect).toBe(false);
  });

  it("leaves the retry to the explicit Tentar novamente", () => {
    expect(options().retry).toBe(false);
  });

  it("requests the report with the injected client, by its relative path and no parameter", async () => {
    const request = vi.fn().mockResolvedValue(makeReport());

    await options(request).queryFn?.({} as never);

    expect(request).toHaveBeenCalledTimes(1);
    expect(request.mock.calls[0]?.[0]).toBe("api/v1/historical-load/report");
    expect(request.mock.calls[0]?.[1]).not.toHaveProperty("params");
  });
});

describe("The report is requested once with the session", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  function renderReportQuery() {
    const requests: Request[] = [];
    server.use(
      http.get(apiUrl("api/v1/historical-load/report"), ({ request }) => {
        requests.push(request.clone());

        return HttpResponse.json(makeReport());
      }),
    );
    // The application defaults, so that only the options of the query count.
    const queryClient = createQueryClient();
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(QueryClientProvider, { client: queryClient }, children);
    const view = renderHook(
      () => useQuery(loadReportQueryOptions(createTestApiClient())),
      { wrapper },
    );

    return { ...view, requests };
  }

  it("One request, with no Authorization header", async () => {
    const { result, requests } = renderReportQuery();

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(requests).toHaveLength(1);
    expect(new URL(requests[0]!.url).pathname).toMatch(
      /\/api\/v1\/historical-load\/report$/,
    );
    expect(requests[0]?.headers.get("Authorization")).toBeNull();
  });

  it("No automatic refresh after 60 seconds", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { result, requests } = renderReportQuery();
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    await act(() => vi.advanceTimersByTimeAsync(60_000));

    expect(requests).toHaveLength(1);
  });
});
