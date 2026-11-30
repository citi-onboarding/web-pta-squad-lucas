import { afterEach, describe, expect, it } from "vitest";

import { formatDate } from "../lib/format-date";

const originalTimezone = process.env.TZ;

describe("formatDate", () => {
  afterEach(() => {
    if (originalTimezone === undefined) {
      delete process.env.TZ;
    } else {
      process.env.TZ = originalTimezone;
    }
  });

  it.each(["America/Maceio", "Pacific/Auckland", "UTC"])(
    "keeps the calendar day received in %s",
    (timezone) => {
      process.env.TZ = timezone;

      expect(formatDate("2026-11-30")).toBe("30/11/2026");
      expect(formatDate("2026-01-01")).toBe("01/01/2026");
    },
  );
});
