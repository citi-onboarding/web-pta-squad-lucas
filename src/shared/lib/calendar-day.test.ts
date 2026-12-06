import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { formatCalendarDay, parseTypedCalendarDay } from "./calendar-day";

const originalTimezone = process.env.TZ;

function restoreTimezone() {
  if (originalTimezone === undefined) {
    delete process.env.TZ;
  } else {
    process.env.TZ = originalTimezone;
  }
}

// Moved unchanged from the former `formatDate` test of the contracts feature.
describe("formatCalendarDay", () => {
  afterEach(restoreTimezone);

  it.each(["America/Maceio", "Pacific/Auckland", "UTC"])(
    "keeps the calendar day received in %s",
    (timezone) => {
      process.env.TZ = timezone;

      expect(formatCalendarDay("2026-11-30")).toBe("30/11/2026");
      expect(formatCalendarDay("2026-01-01")).toBe("01/01/2026");
    },
  );
});

describe.each(["UTC", "America/Recife", "Asia/Tokyo"])(
  "calendar days with the browser in %s",
  (timezone) => {
    beforeEach(() => {
      process.env.TZ = timezone;
    });

    afterEach(restoreTimezone);

    it.each([
      ["2026-12-09", "09/12/2026"],
      ["2025-12-10", "10/12/2025"],
      ["2026-01-01", "01/01/2026"],
      ["2026-12-31", "31/12/2026"],
    ])("formats %s as %s", (isoDay, shown) => {
      expect(formatCalendarDay(isoDay)).toBe(shown);
    });

    it.each([
      ["10/12/2025", "2025-12-10"],
      ["1/3/2026", "2026-03-01"],
      ["01/3/2026", "2026-03-01"],
      ["1/03/2026", "2026-03-01"],
      [" 9/12/2026 ", "2026-12-09"],
      ["29/02/2028", "2028-02-29"],
      ["31/12/2026", "2026-12-31"],
    ])("reads %j as %s", (typed, isoDay) => {
      expect(parseTypedCalendarDay(typed)).toEqual({ ok: true, value: isoDay });
    });

    it.each([
      "30/02/2027",
      "29/02/2027",
      "31/04/2026",
      "00/03/2026",
      "1/13/2026",
      "1/0/2026",
    ])("refuses %j as a day that does not exist", (typed) => {
      expect(parseTypedCalendarDay(typed)).toEqual({
        ok: false,
        reason: "nonexistent",
      });
    });

    it.each([
      "",
      "   ",
      "1/3/26",
      "01-03-2026",
      "01.03.2026",
      "2026-03-01",
      "001/03/2026",
      "1/3/02026",
      "1/3/2026 10:00",
      "um/três/2026",
    ])("refuses %j as outside dd/mm/aaaa", (typed) => {
      expect(parseTypedCalendarDay(typed)).toEqual({
        ok: false,
        reason: "format",
      });
    });
  },
);
