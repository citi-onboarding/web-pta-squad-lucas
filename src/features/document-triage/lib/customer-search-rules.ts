// The same values as the customer search of S2-02 (`src/features/customers`),
// which this feature cannot import (design D4).
export const CUSTOMER_SEARCH_RULES = {
  minLength: 2,
  maxLength: 100,
  debounceMs: 300,
} as const;

export const customerSearchTexts = {
  fieldLabel: "Buscar cliente por nome, código ou CNPJ",
  tooShort: `Digite pelo menos ${CUSTOMER_SEARCH_RULES.minLength} caracteres.`,
  pending: "Buscando clientes…",
  none: "Nenhum cliente encontrado.",
  failed: "Não foi possível buscar clientes.",
  retry: "Tentar novamente",
} as const;

export const customerStatusLabels = {
  ACTIVE: "Ativo",
  BLOCKED: "Bloqueado",
  INACTIVE: "Inativo",
  PROSPECT: "Prospecto",
} as const;
