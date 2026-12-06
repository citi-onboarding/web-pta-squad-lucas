const money = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export function formatCents(cents: number) {
  return money.format(cents / 100);
}

const signedMoney = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  signDisplay: "exceptZero",
});

export function formatSignedCents(cents: number) {
  return signedMoney.format(cents / 100);
}

// Short date and time in the browser's local time zone.
export function formatUpdatedAt(timestamp: number) {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(timestamp);
}

const quantities = new Intl.NumberFormat("pt-BR");

export function formatQuantity(quantity: number, unit: string) {
  return `${quantities.format(quantity)} ${unit}`;
}

export function shortId(id: string) {
  return id.slice(0, 8);
}
