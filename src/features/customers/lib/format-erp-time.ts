import { parseAbsolute } from "@/shared/lib/datetime";

const formatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

// dd/mm/aaaa hh:mm in the browser's time zone, from an instant with `Z` or an
// offset.
export function formatErpTime(iso: string) {
  const parts = formatter.formatToParts(parseAbsolute(iso));
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((candidate) => candidate.type === type)?.value ?? "";

  return `${part("day")}/${part("month")}/${part("year")} ${part("hour")}:${part("minute")}`;
}
