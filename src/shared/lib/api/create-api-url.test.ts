// Change s3-12-web-csv-export: the address of a download link, built with the
// rules of the API client but without making a request.
import { describe, expect, it } from "vitest";

import { browserApiUrl } from "./client";
import { createApiUrl } from "./create-client";
import { env } from "../env/env";

describe("createApiUrl", () => {
  it("resolves a relative path against the base address", () => {
    expect(createApiUrl("https://api.example.com", "api/v1/things")).toBe(
      "https://api.example.com/api/v1/things",
    );
  });

  it("keeps the path of the base address, with or without a final slash", () => {
    expect(createApiUrl("https://api.example.com/v1", "/things")).toBe(
      "https://api.example.com/v1/things",
    );
    expect(createApiUrl("https://api.example.com/v1/", "things")).toBe(
      "https://api.example.com/v1/things",
    );
  });

  it("leaves out empty parameters and encodes the others", () => {
    expect(
      createApiUrl("https://api.example.com", "things", {
        q: "Bar & Café",
        status: undefined,
        customerId: null,
        page: 2,
      }),
    ).toBe("https://api.example.com/things?q=Bar+%26+Caf%C3%A9&page=2");
  });

  it.each([
    "https://evil.example/things",
    "//evil.example/things",
    "javascript:alert(1)",
    "",
  ])("refuses the path %j, so no credential can leave the API", (path) => {
    expect(() => createApiUrl("https://api.example.com", path)).toThrow(
      "API request paths must be relative URLs.",
    );
  });
});

describe("browserApiUrl", () => {
  it("uses the API address of the environment", () => {
    expect(browserApiUrl("api/v1/customers/export", { q: "sol" })).toBe(
      new URL(
        "api/v1/customers/export?q=sol",
        `${env.VITE_API_URL}/`,
      ).toString(),
    );
  });
});
