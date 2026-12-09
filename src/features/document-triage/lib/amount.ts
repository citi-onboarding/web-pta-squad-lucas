// The largest amount the registration accepts, in cents.
const MAX_CENTS = "2147483647";

const amountFormatter = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

// 3500000 cents → "35.000,00", the form's amount field.
export function formatAmountInput(cents: number): string {
  return amountFormatter.format(cents / 100);
}

export type TypedAmount =
  { ok: true; cents: number } | { ok: false; reason: "format" | "too_large" };

// Digits, or digits grouped by "." in threes, then optionally "," and one or
// two decimals; an optional "R$" first.
const TYPED_AMOUNT_PATTERN =
  /^(?:R\$\s*)?(\d+|\d{1,3}(?:\.\d{3})+)(?:,(\d{1,2}))?$/;

// Computed on digit strings, so that no floating point changes a cent.
export function parseTypedAmount(typed: string): TypedAmount {
  const match = typed.trim().match(TYPED_AMOUNT_PATTERN);

  if (!match) {
    return { ok: false, reason: "format" };
  }

  const [, integer, decimals = ""] = match;
  const digits = `${integer!.replaceAll(".", "")}${decimals.padEnd(2, "0")}`;
  const cents = digits.replace(/^0+(?=\d)/, "");

  if (
    cents.length > MAX_CENTS.length ||
    (cents.length === MAX_CENTS.length && cents > MAX_CENTS)
  ) {
    return { ok: false, reason: "too_large" };
  }

  return { ok: true, cents: Number(cents) };
}
