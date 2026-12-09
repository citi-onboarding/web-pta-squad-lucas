import { parseWallClock } from "./datetime";

// The API sends calendar days as YYYY-MM-DD. Splitting the string avoids the
// UTC-midnight shift that `new Date("YYYY-MM-DD")` causes in local time.
export function formatCalendarDay(isoDay: string): string {
  const [year, month, day] = isoDay.split("-");

  return `${day}/${month}/${year}`;
}

export type TypedCalendarDay =
  { ok: true; value: string } | { ok: false; reason: "format" | "nonexistent" };

const TYPED_DAY_PATTERN = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/;

// Reads a day typed as d/m/aaaa or dd/mm/aaaa into YYYY-MM-DD, telling a text
// outside the format from a day that does not exist in the calendar.
export function parseTypedCalendarDay(typed: string): TypedCalendarDay {
  const match = typed.trim().match(TYPED_DAY_PATTERN);

  if (!match) {
    return { ok: false, reason: "format" };
  }

  const [, day, month, year] = match;
  const value = `${year}-${month!.padStart(2, "0")}-${day!.padStart(2, "0")}`;

  try {
    parseWallClock(`${value}T00:00:00`);
  } catch {
    return { ok: false, reason: "nonexistent" };
  }

  return { ok: true, value };
}
