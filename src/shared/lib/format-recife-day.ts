import { parseAbsolute } from "./datetime";

const date = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Recife",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

export function formatRecifeDay(instant: string) {
  return date.format(parseAbsolute(instant));
}
