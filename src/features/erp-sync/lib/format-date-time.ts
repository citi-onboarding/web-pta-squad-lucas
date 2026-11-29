function localParts(timestamp: number) {
  const parts = new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(timestamp);
  const value = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";

  return {
    day: value("day"),
    month: value("month"),
    year: value("year"),
    hour: value("hour"),
    minute: value("minute"),
  };
}

// DD/MM/YYYY HH:mm in the browser's local time zone.
export function formatDateTime(timestamp: number) {
  const { day, month, year, hour, minute } = localParts(timestamp);

  return `${day}/${month}/${year} ${hour}:${minute}`;
}

// HH:mm in the browser's local time zone.
export function formatTime(timestamp: number) {
  const { hour, minute } = localParts(timestamp);

  return `${hour}:${minute}`;
}

export function isSameLocalDay(first: number, second: number) {
  const a = localParts(first);
  const b = localParts(second);

  return a.day === b.day && a.month === b.month && a.year === b.year;
}
