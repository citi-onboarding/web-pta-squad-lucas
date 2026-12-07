// API calendar dates arrive as YYYY-MM-DD; splitting avoids local UTC-midnight shifts.
export function formatDueDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-");
  return `${day}/${month}/${year}`;
}
