import { describe, expect, it } from "vitest";

import {
  contractRegistrationBodySchema,
  registeredContractSchema,
  registrationProblemSchema,
} from "../types/contract-registration";
import { contractCustomers, registeredIpojuca } from "./contract-fixtures";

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

function without(value: Record<string, unknown>, field: string) {
  return Object.fromEntries(
    Object.entries(value).filter(([key]) => key !== field),
  );
}

describe("registeredContractSchema", () => {
  it("parses the 201 contract list entry unchanged", () => {
    expect(registeredContractSchema.parse(registeredIpojuca)).toEqual(
      registeredIpojuca,
    );
  });

  it.each(["NOTICE_OVERDUE", "NOTIFY_BY", "ON_TRACK", "EXPIRED"])(
    "accepts the status %s",
    (kind) => {
      expect(
        registeredContractSchema.safeParse({
          ...registeredIpojuca,
          status: { kind },
        }).success,
      ).toBe(true);
    },
  );

  it.each([
    "id",
    "number",
    "customer",
    "endDate",
    "noticeDays",
    "noticeDeadline",
    "autoRenew",
    "hasAmendment",
    "status",
    "daysUntilDeadline",
  ])("rejects an entry without %s", (field) => {
    expect(
      registeredContractSchema.safeParse(without(registeredIpojuca, field))
        .success,
    ).toBe(false);
  });

  it.each([
    ["a customer without its name", { customer: { code: "C0093" } }],
    ["a deadline that is not a day", { noticeDeadline: "24/11/2026" }],
    ["a deadline that does not exist", { noticeDeadline: "2026-02-30" }],
    ["a status outside the list", { status: { kind: "SOON" } }],
  ])("rejects %s", (_, overrides) => {
    expect(
      registeredContractSchema.safeParse({ ...registeredIpojuca, ...overrides })
        .success,
    ).toBe(false);
  });
});

describe("registrationProblemSchema", () => {
  it("reads the paths of a 400 problem body", () => {
    expect(
      registrationProblemSchema.parse({
        type: "about:blank",
        title: "Bad Request",
        status: 400,
        detail: "SERVER DETAIL",
        errors: [{ path: "endDate", message: "SERVER MESSAGE" }],
      }),
    ).toMatchObject({ errors: [{ path: "endDate" }] });
  });

  it("accepts a problem body without errors", () => {
    expect(
      registrationProblemSchema.safeParse({ title: "Bad Request" }).success,
    ).toBe(true);
  });

  it.each([
    ["errors that are not a list", { errors: "endDate" }],
    ["an error without a path", { errors: [{ message: "x" }] }],
    ["a path that is not a text", { errors: [{ path: 1 }] }],
  ])("rejects %s", (_, problem) => {
    expect(registrationProblemSchema.safeParse(problem).success).toBe(false);
  });
});

describe("contractRegistrationBodySchema", () => {
  it("accepts the documented body", () => {
    expect(contractRegistrationBodySchema.parse(body)).toEqual(body);
  });

  it("rejects any other field", () => {
    expect(
      contractRegistrationBodySchema.safeParse({ ...body, file: "x" }).success,
    ).toBe(false);
  });

  it.each(Object.keys(body))("rejects a body without %s", (field) => {
    expect(
      contractRegistrationBodySchema.safeParse(without(body, field)).success,
    ).toBe(false);
  });
});
