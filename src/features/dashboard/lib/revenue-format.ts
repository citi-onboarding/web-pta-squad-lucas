import { parseWallClock } from "@/shared/lib/datetime";

const percent = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });

export function formatPercent(value: number) {
  return percent.format(value).replace("-", "−") + "%";
}

function shortDate(day: string) {
  return day.slice(8, 10) + "/" + day.slice(5, 7);
}

export function weekRange(start: string, end: string) {
  return shortDate(start) + " a " + shortDate(end);
}

// The Monday of the week that holds a calendar day.
export function mondayOf(day: string) {
  const date = new Date(parseWallClock(day + "T00:00:00"));
  date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
  return date.toISOString().slice(0, 10);
}

const recifeDay = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Recife",
});

// Today's calendar day where the business operates.
export function todayInRecife(now: Date) {
  return recifeDay.format(now);
}

export function stepWeek(day: string, direction: -1 | 1) {
  const date = new Date(parseWallClock(day + "T00:00:00"));
  date.setUTCDate(date.getUTCDate() + 7 * direction);
  return date.toISOString().slice(0, 10);
}
