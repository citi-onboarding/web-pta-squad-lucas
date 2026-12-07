import { afterEach, describe, expect, it } from "vitest";

import { formatDateTime } from "../lib/format-date-time";

const originalTimezone = process.env.TZ;

describe("order date and time", () => {
  afterEach(() => {
    if (originalTimezone === undefined) {
      delete process.env.TZ;
    } else {
      process.env.TZ = originalTimezone;
    }
  });

  // The browser's zone must not matter: both differ from São Paulo.
  it.each(["UTC", "Asia/Tokyo"])(
    "shows São Paulo time when the browser is in %s",
    (timezone) => {
      process.env.TZ = timezone;

      expect(formatDateTime(Date.parse("2026-12-05T13:30:00.000Z"))).toBe(
        "05/12/2026 10:30",
      );
      // The day and the year change with the zone.
      expect(formatDateTime(Date.parse("2026-01-01T02:00:00.000Z"))).toBe(
        "31/12/2025 23:00",
      );
      // Midnight is hour 00, not 24.
      expect(formatDateTime(Date.parse("2026-12-05T03:05:00.000Z"))).toBe(
        "05/12/2026 00:05",
      );
    },
  );
});
