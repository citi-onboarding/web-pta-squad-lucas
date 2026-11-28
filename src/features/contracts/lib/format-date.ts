// The API sends calendar days as YYYY-MM-DD. Splitting the string avoids the
// UTC-midnight shift that `new Date("YYYY-MM-DD")` causes in local time.
export function formatDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-");

  return `${day}/${month}/${year}`;
}
