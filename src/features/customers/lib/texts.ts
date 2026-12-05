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

export const cardTexts = {
  backToSearch: "Voltar à busca",
  pending: "Carregando cliente…",
  missing: "Cliente não encontrado.",
  failed: "Não foi possível carregar o cliente.",
  segment: "Segmento",
  noSeller: searchTexts.noSeller,
  erpSeller: "Vendedor no ERP:",
  credit: "Crédito",
  limit: "Limite de crédito",
  open: "Em aberto",
  overdue: "Vencido",
  available: "Crédito disponível",
  exceededBy: "Limite excedido em",
  overdueTitle: "Títulos vencidos",
  overdueRegion: "Tabela de títulos vencidos",
  nothingOverdue: "Nenhum título vencido.",
  newOrder: "Novo pedido",
  risk: "Risco de perda",
  riskUnavailable: "Ainda não disponível.",
} as const;

export const overdueColumnTitles = [
  "Título",
  "Parcela",
  "Vencimento",
  "Valor",
  "Atraso",
];

const inactiveReasons: Record<CustomerStatus, string> = {
  // Not expected from the server: an active customer can receive orders.
  ACTIVE: "Pedido indisponível: o cliente não está ativo.",
  BLOCKED: "Pedido indisponível: o cliente está bloqueado.",
  INACTIVE: "Pedido indisponível: o cliente está inativo.",
  PROSPECT: "Pedido indisponível: o cliente ainda é um prospecto.",
};

export function unavailableReason(
  reason: "customer-not-active" | "role-cannot-order",
  status: CustomerStatus,
) {
  return reason === "role-cannot-order"
    ? "Pedido indisponível: o financeiro não monta pedidos."
    : inactiveReasons[status];
}

export function daysMessage(days: number) {
  return days === 1 ? "1 dia" : `${days} dias`;
}

export function countMessage(count: number) {
  if (count === 0) {
    return "Nenhum cliente encontrado.";
  }

  return count === 1 ? "1 cliente encontrado" : `${count} clientes encontrados`;
}
