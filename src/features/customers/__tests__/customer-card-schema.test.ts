// Change s3-09-web-customer-refresh, requirement "Time of the last ERP reading".
import { describe, expect, it } from "vitest";

import { customerCardSchema } from "../types/customer";

function card(overrides: Record<string, unknown> = {}) {
  return {
    id: "00000000-0000-4000-8000-000000000001",
    erpId: "C0001",
    name: "Construtora Maracatu Ltda",
    cnpj: "61636375000137",
    city: "Recife",
    state: "PE",
    segment: "Construção",
    status: "ACTIVE",
    seller: null,
    erpSellerName: null,
    credit: {
      limitCents: 1_000_000,
      openCents: 300_000,
      overdueCents: 200_000,
      availableCents: 500_000,
    },
    overdueReceivables: [],
    newOrder: { allowed: true, reason: null },
    risk: null,
    erpRefreshedAt: "2026-12-10T15:30:00.000Z",
    ...overrides,
  };
}

describe("card schema: erpRefreshedAt", () => {
  it.each([
    ["Z", "2026-12-10T15:30:00.000Z"],
    ["Z without milliseconds", "2026-12-10T15:30:00Z"],
    ["a numeric offset", "2026-12-10T12:30:00.000-03:00"],
  ])("accepts a date-time with %s", (_label, value) => {
    const parsed = customerCardSchema.parse(card({ erpRefreshedAt: value }));

    expect(parsed.erpRefreshedAt).toBe(value);
  });

  it("accepts null, for a customer never read with a recorded time", () => {
    const parsed = customerCardSchema.parse(card({ erpRefreshedAt: null }));

    expect(parsed.erpRefreshedAt).toBeNull();
  });

  it("refuses an answer without the field: it is required", () => {
    const withoutField: Record<string, unknown> = card();
    delete withoutField.erpRefreshedAt;

    expect(customerCardSchema.safeParse(withoutField).success).toBe(false);
  });

  it.each([
    ["a date-time without an offset", "2026-12-10T15:30:00"],
    ["a date without a time", "2026-12-10"],
    ["text that is not a date", "yesterday"],
    ["an empty string", ""],
    ["a number", 1_765_380_600_000],
  ])("refuses %s", (_label, value) => {
    expect(
      customerCardSchema.safeParse(card({ erpRefreshedAt: value })).success,
    ).toBe(false);
  });

  it("refuses an impossible calendar date, so it never fails while rendering", () => {
    expect(
      customerCardSchema.safeParse(
        card({ erpRefreshedAt: "2026-02-31T10:00:00Z" }),
      ).success,
    ).toBe(false);
  });
});
