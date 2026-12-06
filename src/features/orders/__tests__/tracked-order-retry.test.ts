import { onlineManager } from "@tanstack/react-query";
import type { QueryClient } from "@tanstack/react-query";
import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";
import { apiUrl, createTestApiClient } from "@/shared/testing/test-api-client";

import {
  trackedOrderQueryOptions,
  trackedOrdersQueryOptions,
} from "../queries/tracked-order-queries";
import { sentDetail } from "./tracked-order-fixtures";
import { problem } from "./tracked-order-handlers";

// The client is built before the simulated server starts, so it must look
// fetch up on each call.
const client = createTestApiClient({
  fetch: (input, init) => globalThis.fetch(input, init),
});
const seller = {
  id: "3f0c8a52-6d1e-4b7a-9c43-2a5e8f1b7d90",
  role: "SELLER",
} as const;

const targets = [
  {
    name: "list",
    url: apiUrl("api/v1/orders/mine"),
    load: (queryClient: QueryClient) =>
      queryClient.fetchInfiniteQuery(
        trackedOrdersQueryOptions(client, seller, {}),
      ),
  },
  {
    name: "detail",
    url: apiUrl(`api/v1/orders/mine/${sentDetail.id}`),
    load: (queryClient: QueryClient) =>
      queryClient.fetchQuery(
        trackedOrderQueryOptions(client, seller, sentDetail.id),
      ),
  },
];

const queryClients = new Set<QueryClient>();

// The application's own defaults, without the pause between attempts.
function appQueryClient() {
  const queryClient = createQueryClient();
  const defaults = queryClient.getDefaultOptions();
  queryClient.setDefaultOptions({
    ...defaults,
    queries: { ...defaults.queries, retryDelay: 0 },
  });
  queryClients.add(queryClient);

  return queryClient;
}

function answer(url: string, respond: () => Response) {
  const requests: string[] = [];
  server.use(
    http.get(url, ({ request }) => {
      requests.push(request.url);

      return respond();
    }),
  );

  return requests;
}

afterEach(() => {
  // Cleared while still offline, so that no paused query resumes.
  queryClients.forEach((queryClient) => queryClient.clear());
  queryClients.clear();
  onlineManager.setOnline(true);
});

describe.each(targets)(
  "order tracking automatic retries of the $name",
  ({ url, load }) => {
    it.each([400, 401, 403, 404])("does not repeat a %i", async (status) => {
      const requests = answer(url, () => problem(status));

      await expect(load(appQueryClient())).rejects.toThrow();

      expect(requests).toHaveLength(1);
    });

    it.each([
      ["500", () => problem(500)],
      ["408", () => problem(408)],
      ["429", () => problem(429)],
      ["contract mismatch", () => HttpResponse.json({ unexpected: true })],
      ["lost connection", () => HttpResponse.error()],
    ])("repeats a %s once", async (_failure, respond) => {
      const requests = answer(url, respond);

      await expect(load(appQueryClient())).rejects.toThrow();

      expect(requests).toHaveLength(2);
    });

    it("attempts and fails while the browser is offline", async () => {
      const requests = answer(url, () => HttpResponse.error());
      onlineManager.setOnline(false);

      load(appQueryClient()).catch(() => undefined);

      await vi.waitFor(() => expect(requests).toHaveLength(2), {
        timeout: 1000,
      });
    });
  },
);
