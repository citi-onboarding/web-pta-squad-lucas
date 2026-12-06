import { describe, expect, it } from "vitest";

import { problemFields } from "../lib/registration-problem";

function problem(...paths: string[]) {
  return {
    type: "about:blank",
    title: "Bad Request",
    status: 400,
    detail: "SERVER DETAIL",
    errors: paths.map((path) => ({ path, message: "SERVER MESSAGE" })),
  };
}

describe("problemFields", () => {
  it.each([
    ["number", "number"],
    ["customerId", "customer"],
    ["startDate", "startDate"],
    ["endDate", "endDate"],
    ["noticeDays", "noticeDays"],
    ["autoRenew", "autoRenew"],
    ["hasAmendment", "hasAmendment"],
    ["paymentTerms", "paymentTerms"],
    ["minVolumeCents", "minVolumeCents"],
  ])("maps the path %s to the field %s", (path, field) => {
    expect(problemFields(problem(path))).toEqual([field]);
  });

  it("reads the first segment of a path joined with dots", () => {
    expect(problemFields(problem("endDate.0"))).toEqual(["endDate"]);
  });

  it("ignores paths that are not fields of the form", () => {
    expect(problemFields(problem("file", "", "body", "number"))).toEqual([
      "number",
    ]);
  });

  it("lists each field once, in form order", () => {
    expect(
      problemFields(problem("minVolumeCents", "endDate", "number", "endDate")),
    ).toEqual(["number", "endDate", "minVolumeCents"]);
  });

  it("names no field for a problem without errors", () => {
    expect(problemFields({ title: "Bad Request", status: 400 })).toEqual([]);
  });

  it.each([
    ["no body", undefined],
    ["a text body", "Bad Request"],
    ["a null body", null],
    ["errors that are not a list", { errors: "endDate" }],
    ["errors without a path", { errors: [{ message: "x" }] }],
  ])("names no field for %s", (_, body) => {
    expect(problemFields(body)).toEqual([]);
  });
});
