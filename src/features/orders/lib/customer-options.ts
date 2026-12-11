import { filterTexts } from "./tracked-order-texts";

type CustomerOption = { id: string; name: string };

// One option per customer, by name. The selected customer is always offered,
// also when no loaded order names it.
export function customerOptions(
  customers: CustomerOption[],
  selectedId: string | undefined,
) {
  const namesById = new Map(customers.map(({ id, name }) => [id, name]));

  if (selectedId && !namesById.has(selectedId)) {
    namesById.set(selectedId, filterTexts.selectedCustomer);
  }

  return [...namesById]
    .map(([id, name]) => ({ id, name }))
    .sort((first, second) => first.name.localeCompare(second.name, "pt-BR"));
}

export function sellerOptions(
  sellers: CustomerOption[],
  selectedId: string | undefined,
) {
  const namesById = new Map(sellers.map(({ id, name }) => [id, name]));

  if (selectedId && !namesById.has(selectedId)) {
    namesById.set(selectedId, filterTexts.selectedSeller);
  }

  return [...namesById]
    .map(([id, name]) => ({ id, name }))
    .sort((first, second) => first.name.localeCompare(second.name, "pt-BR"));
}
