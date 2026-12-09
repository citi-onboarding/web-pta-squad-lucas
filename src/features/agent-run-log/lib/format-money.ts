// Amounts are millionths of a US cent. Everything is done on BigInt: dividing
// by 10^8 in floating point would round some values the wrong way.
const DOLLAR = 100_000_000n;
const CENT = DOLLAR / 100n;
const SIGNIFICANT_DIGITS = 4;
const FRACTION_DIGITS = 8;

// Halves up; the amount is never negative.
function roundTo(amount: bigint, unit: bigint) {
  return ((amount + unit / 2n) / unit) * unit;
}

// Rounded to the cent, with a thousands separator.
function formatDollars(amount: bigint) {
  const cents = roundTo(amount, CENT) / CENT;
  const dollars = (cents / 100n).toLocaleString("pt-BR");

  return `US$ ${dollars},${String(cents % 100n).padStart(2, "0")}`;
}

export function formatMoney(microcents: number | null) {
  if (microcents === null) return "—";

  const amount = BigInt(microcents);
  if (amount >= DOLLAR || amount === 0n) return formatDollars(amount);

  const extraDigits = String(amount).length - SIGNIFICANT_DIGITS;
  const rounded =
    extraDigits > 0 ? roundTo(amount, 10n ** BigInt(extraDigits)) : amount;
  if (rounded >= DOLLAR) return formatDollars(rounded);

  // Below one dollar: drop the zeros after the second decimal place.
  const fraction = String(rounded)
    .padStart(FRACTION_DIGITS, "0")
    .replace(/0+$/, "")
    .padEnd(2, "0");

  return `US$ 0,${fraction}`;
}
