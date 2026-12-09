import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { server } from "@/shared/testing/msw/server";
import { apiUrl, createTestApiClient } from "@/shared/testing/test-api-client";

import { registerContract } from "../api/register-contract";
import { registerContractMutationOptions } from "../queries/register-contract-mutation";
import { contractCustomers, registeredIpojuca } from "./contract-fixtures";

const CONTRACTS_URL = apiUrl("api/v1/contracts");

const body = {
  number: "CF-2025-019",
  customerId: contractCustomers.ipojuca.id,
  startDate: "2025-12-10",
  endDate: "2026-12-09",
  noticeDays: 15,
  autoRenew: false,
  hasAmendment: false,
  paymentTerms: "Boleto em 28 dias",
  minVolumeCents: 3_500_000,
};

function stubRegistration(respond: () => Response) {
  const requests: Request[] = [];

  server.use(
    http.post(CONTRACTS_URL, ({ request }) => {
      requests.push(request.clone());

      return respond();
    }),
  );

  return requests;
}

describe("registerContract", () => {
  it("sends one POST to api/v1/contracts with the JSON body", async () => {
    const requests = stubRegistration(() =>
      HttpResponse.json(registeredIpojuca, { status: 201 }),
    );

    await expect(
      registerContract(createTestApiClient(), body),
    ).resolves.toEqual(registeredIpojuca);

    expect(requests).toHaveLength(1);
    const [request] = requests;
    expect(request!.method).toBe("POST");
    expect(request!.url).toBe(CONTRACTS_URL);
    expect(request!.headers.get("Content-Type")).toBe("application/json");
    await expect(request!.json()).resolves.toEqual(body);
  });

  it("fails when the 201 is outside the contract", async () => {
    stubRegistration(() =>
      HttpResponse.json({ ...registeredIpojuca, number: 19 }, { status: 201 }),
    );

    await expect(
      registerContract(createTestApiClient(), body),
    ).rejects.toMatchObject({ name: "ApiContractError", status: 201 });
  });

  it("fails with the status and the problem body of a refusal", async () => {
    const problem = {
      title: "Conflict",
      status: 409,
      detail: "A contract with this number already exists.",
    };
    stubRegistration(() => HttpResponse.json(problem, { status: 409 }));

    await expect(
      registerContract(createTestApiClient(), body),
    ).rejects.toMatchObject({ name: "ApiError", status: 409, body: problem });
  });

  it("does not repeat the request after a failure", async () => {
    const requests = stubRegistration(() => HttpResponse.error());

    await expect(
      registerContract(createTestApiClient(), body),
    ).rejects.toBeInstanceOf(Error);

    expect(requests).toHaveLength(1);
  });
});

describe("registerContractMutationOptions", () => {
  function options(request = vi.fn()) {
    return registerContractMutationOptions({ request } as unknown as ApiClient);
  }

  it("sends the body through the injected client", async () => {
    const request = vi.fn().mockResolvedValue(registeredIpojuca);

    await options(request).mutationFn?.(body, {} as never);

    expect(request).toHaveBeenCalledTimes(1);
    expect(request).toHaveBeenCalledWith(
      "api/v1/contracts",
      expect.objectContaining({ method: "POST", body }),
    );
  });

  it("never repeats a registration on its own", () => {
    expect(options().retry).toBe(false);
  });

  it("does not keep the answer in the cache", () => {
    expect(options().gcTime).toBe(0);
  });

  it("keeps working while the browser is offline", () => {
    expect(options().networkMode).toBe("always");
  });
});
