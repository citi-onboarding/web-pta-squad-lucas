// Change s3-09-web-customer-refresh, requirement "Time of the last ERP reading".
// Vitest runs in America/Maceio (UTC-03:00, no daylight saving time).
import { describe, expect, it } from "vitest";

import { formatErpTime } from "./format-erp-time";

describe("formatErpTime", () => {
  it("writes the instant as dd/mm/aaaa hh:mm in the browser's time zone", () => {
    expect(formatErpTime("2026-12-10T15:30:00.000Z")).toBe("10/12/2026 12:30");
  });

  it("reads a numeric offset as the same instant", () => {
    expect(formatErpTime("2026-12-10T12:30:00-03:00")).toBe("10/12/2026 12:30");
  });

  it("moves to the previous day when the zone is behind UTC", () => {
    expect(formatErpTime("2026-12-10T01:05:00Z")).toBe("09/12/2026 22:05");
  });

  it("does not show seconds", () => {
    expect(formatErpTime("2026-12-10T15:30:59Z")).toBe("10/12/2026 12:30");
  });
});
