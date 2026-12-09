import { QueryClient } from "@tanstack/react-query";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { server } from "@/shared/testing/msw/server";
import { apiUrl, createTestApiClient } from "@/shared/testing/test-api-client";

import { searchCustomers } from "../api/search-customers";
import { customerSearchQueryOptions } from "../queries/customer-search-query";
import { customerSearchSchema } from "../types/customer-search";
import { searchedCustomer } from "./contract-fixtures";

const CUSTOMERS_URL = apiUrl("api/v1/customers");

const manager = { id: "user-1", role: "MANAGER" } as const;

function picked(customer: ReturnType<typeof searchedCustomer>) {
  const { id, erpId, name, cnpj, status } = customer;

  return { id, erpId, name, cnpj, status };
}

function stubSearch(respond: () => Response) {
  const requests: Request[] = [];

  server.use(
    http.get(CUSTOMERS_URL, ({ request }) => {
      requests.push(request.clone());

      return respond();
    }),
  );

  return requests;
}

describe("customerSearchSchema", () => {
  it("keeps only the five fields the contract form reads", () => {
    expect(
      customerSearchSchema.parse({ customers: [searchedCustomer(1)] }),
    ).toEqual({ customers: [picked(searchedCustomer(1))] });
  });

  it.each(["ACTIVE", "BLOCKED", "INACTIVE", "PROSPECT"])(
    "accepts the status %s",
    (status) => {
      expect(
        customerSearchSchema.safeParse({
          customers: [{ ...searchedCustomer(1), status }],
        }).success,
      ).toBe(true);
    },
  );

  it.each([
    ["a status outside the list", { status: "DELETED" }],
    ["a customer without its name", { name: undefined }],
    ["an id that is not a text", { id: 1 }],
    ["an id that is not a UUID", { id: "customer-1" }],
  ])("rejects %s", (_, overrides) => {
    expect(
      customerSearchSchema.safeParse({
        customers: [{ ...searchedCustomer(1), ...overrides }],
      }).success,
    ).toBe(false);
  });

  it("rejects an answer without customers", () => {
    expect(customerSearchSchema.safeParse({}).success).toBe(false);
  });
});

describe("searchCustomers", () => {
  it("sends one GET to api/v1/customers with the text as q", async () => {
    const requests = stubSearch(() =>
      HttpResponse.json({
        customers: [searchedCustomer(2), searchedCustomer(1)],
      }),
    );

    await expect(
      searchCustomers(createTestApiClient(), "Ipojuca"),
    ).resolves.toEqual({
      customers: [picked(searchedCustomer(2)), picked(searchedCustomer(1))],
    });

    expect(requests).toHaveLength(1);
    expect(requests[0]!.method).toBe("GET");
    const url = new URL(requests[0]!.url);
    expect(`${url.origin}${url.pathname}`).toBe(CUSTOMERS_URL);
    expect(url.searchParams.get("q")).toBe("Ipojuca");
  });

  it("fails when the answer is outside the contract", async () => {
    stubSearch(() => HttpResponse.json({ customers: [{ id: 1 }] }));

    await expect(
      searchCustomers(createTestApiClient(), "Ipojuca"),
    ).rejects.toMatchObject({ name: "ApiContractError" });
  });
});

describe("customerSearchQueryOptions", () => {
  const client = createTestApiClient();

  it("keys the search by the feature, the reader, and the text", () => {
    expect(
      customerSearchQueryOptions(client, manager, "Ipojuca").queryKey,
    ).toEqual([
      "document-triage",
      "customer-search",
      "user-1",
      "MANAGER",
      "Ipojuca",
    ]);
  });

  it.each([
    ["another reader", { id: "user-2", role: "MANAGER" } as const, "Ipojuca"],
    ["another role", { id: "user-1", role: "SELLER" } as const, "Ipojuca"],
    ["another text", manager, "Sobral"],
  ])("uses another key for %s", (_, reader, text) => {
    expect(
      customerSearchQueryOptions(client, reader, text).queryKey,
    ).not.toEqual(
      customerSearchQueryOptions(client, manager, "Ipojuca").queryKey,
    );
  });

  it.each([
    ["", false],
    ["I", false],
    ["Ip", true],
    ["Ipojuca", true],
  ])("searches %j: %s", (text, enabled) => {
    expect(customerSearchQueryOptions(client, manager, text).enabled).toBe(
      enabled,
    );
  });

  it("does not retry a failed search on its own", () => {
    expect(customerSearchQueryOptions(client, manager, "Ip").retry).toBe(false);
  });

  it("keeps working while the browser is offline", () => {
    expect(customerSearchQueryOptions(client, manager, "Ip").networkMode).toBe(
      "always",
    );
  });

  it("fetches the search through the injected client", async () => {
    const requests = stubSearch(() =>
      HttpResponse.json({ customers: [searchedCustomer(3)] }),
    );
    const queryClient = new QueryClient();

    // Created once MSW listens, so that the client uses the intercepted fetch.
    await expect(
      queryClient.fetchQuery(
        customerSearchQueryOptions(createTestApiClient(), manager, "Ipojuca"),
      ),
    ).resolves.toEqual({ customers: [picked(searchedCustomer(3))] });
    expect(requests).toHaveLength(1);
  });
});
