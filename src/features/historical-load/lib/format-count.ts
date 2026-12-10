const countFormat = new Intl.NumberFormat("pt-BR");

// A count with "." between thousands, as in 8.313.
export function formatCount(count: number) {
  return countFormat.format(count);
}

// A count with its noun: "1 linha com correção", "3 linhas com correção" or
// the sentence for none.
export function formatCountWithNoun(
  count: number,
  { one, many, none }: { one: string; many: string; none: string },
) {
  if (count === 0) return none;

  return count === 1 ? `1 ${one}` : `${formatCount(count)} ${many}`;
}
