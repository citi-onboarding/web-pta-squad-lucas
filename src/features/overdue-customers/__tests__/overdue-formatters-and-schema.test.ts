import { describe, expect, it } from "vitest";

import { formatCents } from "@/shared/lib/format-cents";
import { formatDueDate } from "../lib/format-due-date";
import { overdueCustomersResponseSchema } from "../types/overdue-customer";

import { overdueCustomersFixture } from "./fixtures";

describe("overdue-customers formatters and response schema", () => {
  it("formats integer cents as BRL currency", () => {
    expect(formatCents(0)).toMatch(/R\$\s*0,00/);
    expect(formatCents(1_439_982)).toMatch(/R\$\s*14\.399,82/);
  });

  it("formats YYYY-MM-DD calendar strings as dd/MM/yyyy without timezone shift", () => {
    expect(formatDueDate("2026-10-20")).toBe("20/10/2026");
    expect(formatDueDate("2026-11-01")).toBe("01/11/2026");
  });

  it("validates conformant overdue customers payloads and rejects malformed dates or negative cents", () => {
    expect(
      overdueCustomersResponseSchema.parse(overdueCustomersFixture),
    ).toEqual(overdueCustomersFixture);

    expect(() =>
      overdueCustomersResponseSchema.parse({
        sellers: [],
        items: [
          {
            ...overdueCustomersFixture.items[0],
            overdueCents: -100,
          },
        ],
      }),
    ).toThrow();

    expect(() =>
      overdueCustomersResponseSchema.parse({
        sellers: [],
        items: [
          {
            ...overdueCustomersFixture.items[0],
            receivables: [
              {
                erpId: 901442,
                installment: "2/3",
                dueDate: "20/10/2026",
                daysLate: 30,
                amountCents: 1000,
              },
            ],
          },
        ],
      }),
    ).toThrow();
  });
});
