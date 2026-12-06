// Local copy until the formatters move to src/shared (design D5).
// "YYYY-MM-DD" is rearranged as text: a Date would shift the day in some zones.
export function formatDueDate(isoDate: string) {
  const [year, month, day] = isoDate.split("-");

  return `${day}/${month}/${year}`;
}
