import { MAX_QUANTITY } from "../types/order";

export const quantityRule = "Informe uma quantidade inteira maior que zero.";

// The quantity typed by the seller, or null when it is not acceptable.
export function parseQuantity(text: string) {
  const quantity = /^\d+$/.test(text) ? Number(text) : 0;

  return quantity > 0 && quantity <= MAX_QUANTITY ? quantity : null;
}
