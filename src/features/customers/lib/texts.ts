import type { CustomerCard, CustomerStatus } from "../types/customer";
import { SEARCH_RULES } from "./search-rules";

// The Portuguese texts of the feature.
// Shared by the search and the card.
export const commonTexts = {
  noAccess: "Você não tem acesso a esta página",
  refusedText: "Altere o texto e tente novamente.",
  noSeller: "Sem vendedor",
} as const;

export const searchTexts = {
  title: "Clientes",
  subtitle: "Consulte o cadastro e a situação comercial dos clientes.",
  blockTitle: "Consulta de clientes",
  placeholder: "Buscar por nome, código ou CNPJ",
  clear: "Limpar busca",
  fieldLabel: "Buscar cliente por nome, código ou CNPJ",
  hint: `Digite pelo menos ${SEARCH_RULES.minLength} caracteres.`,
  pending: "Buscando clientes…",
  accentHint: "Digite os acentos como no cadastro.",
  limitReached: `Mostrando ${SEARCH_RULES.resultLimit} clientes. Refine a busca para ver outros.`,
  listLimitReached: `Mostrando ${SEARCH_RULES.listLimit} clientes. Busque para ver os outros.`,
  failed: "Não foi possível buscar os clientes.",
  resultsRegion: "Resultados da busca",
} as const;

// Column headers of the results and labels of the card.
export const fieldLabels = {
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
  erpSeller: "Vendedor no ERP:",
  credit: "Situação de crédito",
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
  riskNote: "Sem avaliação calculada, o risco não deve ser considerado baixo.",
  noLimit: "Sem limite de crédito cadastrado.",
  overdueTotal: "Total vencido",
  overdueCount: (count: number) =>
    count === 1 ? "1 título" : `${count} títulos`,
} as const;

// The refresh of a card from the ERP.
export const refreshTexts = {
  region: "Dados do ERP",
  action: "Atualizar",
  pending: "Atualizando…",
  readAt: (time: string) => `Dados do ERP lidos em ${time}`,
  noTime: "Horário da leitura do ERP não registrado.",
  stale: "Não foi possível atualizar agora. Mostrando dados de",
  staleNoTime: "Não foi possível atualizar agora.",
  leftPortfolio: "Este cliente não está mais disponível para você",
  generic: "Não foi possível atualizar o cliente.",
} as const;

export const overdueColumnTitles = [
  "Título",
  "Parcela",
  "Vencimento",
  "Valor",
  "Atraso",
];

// Why the new order is unavailable (RN-02).
const inactiveReasons: Record<CustomerStatus, string> = {
  // Fallback for an answer the server is not expected to send.
  ACTIVE: "Pedido indisponível: o cliente não está ativo.",
  BLOCKED: "Pedido indisponível: o cliente está bloqueado.",
  INACTIVE: "Pedido indisponível: o cliente está inativo.",
  PROSPECT: "Pedido indisponível: o cliente ainda é um prospecto.",
};

export function unavailableReason(
  reason: NonNullable<CustomerCard["newOrder"]["reason"]>,
  status: CustomerStatus,
) {
  return reason === "role-cannot-order"
    ? "Pedido indisponível: o financeiro não monta pedidos."
    : inactiveReasons[status];
}

// The words of the credit usage bar, with amounts already formatted.
export function creditUsageMessage(
  percent: number,
  open: string,
  overdue: string,
) {
  return `${percent}% do limite de crédito está comprometido: ${open} em aberto e ${overdue} vencido`;
}

// The visible percentage beside the credit usage bar.
export function creditUsageSummary(percent: number) {
  return `${percent}% do limite comprometido`;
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
