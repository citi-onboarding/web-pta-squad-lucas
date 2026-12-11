import { formatCents } from "@/shared/lib/format-cents";

const shortMonth = new Intl.DateTimeFormat("pt-BR", {
  month: "short",
  timeZone: "UTC",
});
const longMonth = new Intl.DateTimeFormat("pt-BR", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
const millions = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const centsPerMillion = 100_000_000;

export function monthAbbreviation(month: string) {
  return shortMonth.format(new Date(`${month}-01T00:00:00Z`)).replace(".", "");
}

export function monthName(month: string) {
  return longMonth.format(new Date(`${month}-01T00:00:00Z`));
}

export function formatMillions(cents: number) {
  return millions.format(cents / centsPerMillion);
}

export function formatSummaryAmount(cents: number) {
  return cents < centsPerMillion
    ? formatCents(cents)
    : `R$ ${formatMillions(cents)} mi`;
}
