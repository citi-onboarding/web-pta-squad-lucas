// Local copy until the formatters move to src/shared (design D5).
const money = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export function formatCents(cents: number) {
  return money.format(cents / 100);
}
