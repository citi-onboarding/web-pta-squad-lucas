function localParts(timestamp: number) {
  const parts = new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(timestamp);

  return (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";
}

// DD/MM/YYYY in the browser's local time zone.
export function formatDate(timestamp: number) {
  const part = localParts(timestamp);

  return `${part("day")}/${part("month")}/${part("year")}`;
}

// HH:mm in the browser's local time zone.
export function formatTime(timestamp: number) {
  const part = localParts(timestamp);

  return `${part("hour")}:${part("minute")}`;
}
