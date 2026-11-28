import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { ApiContractError } from "@/shared/lib/api/errors";
import { createApiClient } from "@/shared/lib/api/create-client";
import { server } from "@/shared/testing/msw/server";

import { getContracts } from "../api/get-contracts";
import { contracts } from "./fixtures";

const url = "http://localhost:3001/api/v1/contracts";
// Built per test: the client captures `fetch`, which MSW patches in `beforeAll`.
const createClient = () =>
  createApiClient({ baseUrl: "http://localhost:3001" });

describe("getContracts", () => {
  it("returns the contracts in the order sent by the API", async () => {
    const reversed = [...contracts].reverse();
    server.use(http.get(url, () => HttpResponse.json(reversed)));

    const result = await getContracts(createClient());

    expect(result.map(({ id }) => id)).toEqual(reversed.map(({ id }) => id));
  });

  it("rejects a response that does not match the contract", async () => {
    server.use(
      http.get(url, () =>
        HttpResponse.json([{ ...contracts[0], status: { kind: "OTHER" } }]),
      ),
    );

    await expect(getContracts(createClient())).rejects.toBeInstanceOf(
      ApiContractError,
    );
  });
});
