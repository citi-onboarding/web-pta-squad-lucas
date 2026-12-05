import type { CustomerStatus } from "../types/customer";
import { SEARCH_RULES } from "./search-rules";

// The Portuguese texts of the feature.
export const searchTexts = {
  title: "Clientes",
  fieldLabel: "Buscar cliente por nome, código ou CNPJ",
  hint: `Digite pelo menos ${SEARCH_RULES.minLength} caracteres.`,
  pending: "Buscando clientes…",
  accentHint: "Digite os acentos como no cadastro.",
  limitReached: `Mostrando ${SEARCH_RULES.resultLimit} clientes. Refine a busca para ver outros.`,
  failed: "Não foi possível buscar os clientes.",
  refusedText: "Altere o texto e tente novamente.",
  noAccess: "Você não tem acesso a esta página",
  retry: "Tentar novamente",
  resultsRegion: "Resultados da busca",
  noSeller: "Sem vendedor",
} as const;

export const columnTitles = {
  name: "Cliente",
  code: "Código",
  cnpj: "CNPJ",
  city: "Cidade/UF",
  status: "Situação",
  seller: "Vendedor",
} as const;

export const statusLabels: Record<CustomerStatus, string> = {
  ACTIVE: "Ativo",
  BLOCKED: "Bloqueado",
  INACTIVE: "Inativo",
  PROSPECT: "Prospecto",
};

export function countMessage(count: number) {
  if (count === 0) {
    return "Nenhum cliente encontrado.";
  }

  return count === 1 ? "1 cliente encontrado" : `${count} clientes encontrados`;
}
