// The Portuguese texts of the order tracking screens. Status labels and history
// reasons have their own files.
export const listTexts = {
  title: "Meus pedidos",
  subtitle: "Acompanhe os pedidos que você criou, do mais novo ao mais antigo.",
  loading: "Carregando pedidos…",
  loadingMore: "Carregando mais pedidos…",
  loadFailed: "Não foi possível carregar os pedidos.",
  nextPageFailed: "Não foi possível carregar mais pedidos.",
  noOrders: "Você ainda não criou nenhum pedido.",
  noMatches: "Nenhum pedido encontrado com esses filtros.",
  loadMore: "Carregar mais",
  noErpNumber: "Sem número no ERP",
} as const;

export const filterTexts = {
  customer: "Cliente",
  allCustomers: "Todos os clientes",
  selectedCustomer: "Cliente selecionado",
  customerNote: "O menu mostra os clientes dos pedidos já carregados.",
  status: "Status",
  allStatuses: "Todos os status",
  clear: "Limpar filtros",
} as const;

export const failureTexts = {
  noAccess: "Você não tem acesso a esta página",
  retry: "Tentar novamente",
} as const;

export function customerCode(code: string) {
  return `Cliente ${code}`;
}

export function erpNumber(number: number) {
  return `Nº no ERP ${number}`;
}

export function countText(count: number, isLast: boolean) {
  const shown =
    count === 1 ? "Mostrando 1 pedido" : `Mostrando ${count} pedidos`;

  return isLast ? `${shown}. Não há mais pedidos.` : shown;
}
