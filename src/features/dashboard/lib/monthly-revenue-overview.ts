import type { MonthlyRevenuePoint } from "../types/monthly-revenue";

function sumAmounts(months: MonthlyRevenuePoint[]) {
  return months.reduce((sum, month) => sum + month.totalCents, 0);
}

export function getMonthlyOverview(months: MonthlyRevenuePoint[]) {
  const first = months[0];
  const latest = months.at(-1);
  if (!first || !latest) return null;

  const years = new Map<string, MonthlyRevenuePoint[]>();
  let best = first;
  for (const point of months) {
    const year = point.month.slice(0, 4);
    const entries = years.get(year) ?? [];
    entries.push(point);
    years.set(year, entries);
    if (point.totalCents > best.totalCents) best = point;
  }

  const currentYear = latest.month.slice(0, 4);
  const previousYear = String(Number(currentYear) - 1);
  const previous = years.get(previousYear) ?? [];
  const current = years.get(currentYear) ?? [];
  const completedCount = Number(latest.month.slice(5)) - 1;
  const priorCompleted = sumAmounts(previous.slice(0, completedCount));
  const lastCompleted = current[completedCount - 1];
  const comparison =
    priorCompleted > 0 && lastCompleted
      ? {
          through: lastCompleted.month,
          percentage:
            ((sumAmounts(current.slice(0, completedCount)) - priorCompleted) /
              priorCompleted) *
            100,
        }
      : null;

  return {
    first,
    latest,
    years,
    best,
    currentYear,
    previousYear,
    previousTotalCents: previous.length ? sumAmounts(previous) : null,
    currentTotalCents: sumAmounts(current),
    comparison,
  };
}
