type CustomerOption = { id: string; name: string };

const SELECTED_NAME = "Cliente selecionado";

// One option per customer, by name. The selected customer is always offered,
// also when no loaded order names it.
export function customerOptions(
  customers: CustomerOption[],
  selectedId: string | undefined,
) {
  const names = new Map(customers.map(({ id, name }) => [id, name]));

  if (selectedId && !names.has(selectedId)) {
    names.set(selectedId, SELECTED_NAME);
  }

  return [...names]
    .map(([id, name]) => ({ id, name }))
    .sort((first, second) => first.name.localeCompare(second.name, "pt-BR"));
}
