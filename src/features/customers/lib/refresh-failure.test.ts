// Change s3-09-web-customer-refresh, requirement "Refresh failures keep the
// current card" and design D5.
import { describe, expect, it } from "vitest";

import { ApiContractError, ApiError } from "@/shared/lib/api/errors";

import { isSessionRefusal, refreshFailureMessage } from "./refresh-failure";

const readAt = "2026-12-10T15:30:00.000Z";
const generic = "Não foi possível atualizar o cliente.";

function apiError(status: number, message = "SERVER MESSAGE") {
  return new ApiError(message, {
    status,
    url: "http://localhost/api/v1/customers/x/refresh",
    body: { title: "Server title", detail: "SERVER DETAIL", message },
  });
}

describe("refreshFailureMessage", () => {
  it.each([502, 503])(
    "says the data shown are from the last reading for %i",
    (status) => {
      expect(refreshFailureMessage(apiError(status), readAt)).toBe(
        "Não foi possível atualizar agora. Mostrando dados de 10/12/2026 12:30",
      );
    },
  );

  it.each([502, 503])(
    "leaves the date out for %i when it is null",
    (status) => {
      expect(refreshFailureMessage(apiError(status), null)).toBe(
        "Não foi possível atualizar agora.",
      );
    },
  );

  it("tells that the customer is no longer available for a 404", () => {
    expect(refreshFailureMessage(apiError(404), readAt)).toBe(
      "Este cliente não está mais disponível para você",
    );
  });

  it.each([400, 409, 429, 500, 504])(
    "uses the generic message for %i",
    (status) => {
      expect(refreshFailureMessage(apiError(status), readAt)).toBe(generic);
    },
  );

  it("uses the generic message when the server did not answer", () => {
    expect(
      refreshFailureMessage(new TypeError("Failed to fetch"), readAt),
    ).toBe(generic);
  });

  it("uses the generic message for an answer outside the contract", () => {
    const error = new ApiContractError("API response did not match.", {
      status: 200,
      url: "http://localhost/api/v1/customers/x/refresh",
      body: {},
      issues: [],
    });

    expect(refreshFailureMessage(error, readAt)).toBe(generic);
  });

  it.each([400, 404, 409, 500, 502, 503])(
    "never shows the text sent by the server for %i",
    (status) => {
      const message = refreshFailureMessage(apiError(status), readAt);

      expect(message).not.toContain("SERVER");
      expect(message).not.toContain("Server title");
    },
  );
});

describe("isSessionRefusal", () => {
  it.each([401, 403])("is true for %i", (status) => {
    expect(isSessionRefusal(apiError(status))).toBe(true);
  });

  it.each([400, 404, 500, 502, 503])("is false for %i", (status) => {
    expect(isSessionRefusal(apiError(status))).toBe(false);
  });

  it("is false for a failure without an answer", () => {
    expect(isSessionRefusal(new TypeError("Failed to fetch"))).toBe(false);
  });
});
