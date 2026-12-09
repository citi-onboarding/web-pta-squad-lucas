import { describe, expect, it } from "vitest";

import { ApiContractError, ApiError } from "@/shared/lib/api/errors";

import { registrationFailure } from "../lib/registration-failure";

const URL = "http://localhost:3001/api/v1/contracts";
const refused = (status: number) =>
  new ApiError("refused", { status, url: URL, body: {} });
const outsideContract = (status: number) =>
  new ApiContractError("outside", { status, url: URL, body: {}, issues: [] });

describe("tone of a registration failure", () => {
  it("is attention for a created answer outside the contract", () => {
    expect(registrationFailure(outsideContract(201)).tone).toBe("attention");
  });

  it.each([
    ["400", refused(400)],
    ["401", refused(401)],
    ["403", refused(403)],
    ["404", refused(404)],
    ["409", refused(409)],
    ["500", refused(500)],
    ["200 outside the contract", outsideContract(200)],
    ["no connection", new TypeError("Failed to fetch")],
  ])("is error for %s", (_, error) => {
    expect(registrationFailure(error).tone).toBe("error");
  });
});

describe("a registration failure after which the list may be out of date", () => {
  it.each([
    ["409", refused(409)],
    ["no connection", new TypeError("Failed to fetch")],
    ["no answer in time", new DOMException("timed out", "TimeoutError")],
    ["201 outside the contract", outsideContract(201)],
  ])("asks for the list again after %s", (_, error) => {
    expect(registrationFailure(error).refreshesList).toBe(true);
  });

  it.each([
    ["409", refused(409)],
    ["no connection", new TypeError("Failed to fetch")],
  ])("does not say that the contract may be stored after %s", (_, error) => {
    expect(registrationFailure(error).mayBeSaved).toBe(false);
  });

  it.each([
    ["400", refused(400)],
    ["401", refused(401)],
    ["403", refused(403)],
    ["404", refused(404)],
    ["500", refused(500)],
    ["200 outside the contract", outsideContract(200)],
  ])("does not ask for the list again after %s", (_, error) => {
    expect(registrationFailure(error).refreshesList).toBe(false);
  });
});
