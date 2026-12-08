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

const month = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "short",
  timeZone: "UTC",
});
const monthWithYear = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

function utcDay(day: string) {
  return new Date(day + "T00:00:00Z");
}

const withoutDots = (text: string) =>
  text.replaceAll(".", "").replace(" de ", " ");

// "30 nov – 06 dez, 2026"; both years when the week crosses one.
export function weekRangeLong(start: string, end: string) {
  if (start.slice(0, 4) !== end.slice(0, 4)) {
    return `${withoutDots(monthWithYear.format(utcDay(start)))} – ${withoutDots(monthWithYear.format(utcDay(end)))}`;
  }
  return `${withoutDots(month.format(utcDay(start)))} – ${withoutDots(month.format(utcDay(end)))}, ${end.slice(0, 4)}`;
}

// "23 nov – 29 nov", for a period whose year is already on screen.
export function weekRangeShort(start: string, end: string) {
  return `${withoutDots(month.format(utcDay(start)))} – ${withoutDots(month.format(utcDay(end)))}`;
}

// The states the company sells in; any other value is shown as received.
const stateNames: Record<string, string> = {
  PE: "Pernambuco",
  PB: "Paraíba",
  RN: "Rio Grande do Norte",
  CE: "Ceará",
  AL: "Alagoas",
  BA: "Bahia",
  SE: "Sergipe",
  PI: "Piauí",
};

export function stateName(state: string) {
  return stateNames[state] ?? state;
}
