// The Portuguese texts of the order tracking screens. Status labels and history
// reasons have their own files.
export const listTexts = {
  title: "Meus pedidos",
  allTitle: "Pedidos",
  subtitle:
    "Acompanhe os pedidos da sua carteira, do mais novo ao mais antigo.",
  allSubtitle:
    "Acompanhe os pedidos de todos os vendedores, do mais novo ao mais antigo.",
  loading: "Carregando pedidos…",
  loadingMore: "Carregando mais pedidos…",
  loadFailed: "Não foi possível carregar os pedidos.",
  nextPageFailed: "Não foi possível carregar mais pedidos.",
  noOrders: "Você ainda não criou nenhum pedido.",
  noAllOrders: "Nenhum pedido registrado ainda.",
  noMatches: "Nenhum pedido encontrado com esses filtros.",
  loadMore: "Carregar mais",
  noErpNumber: "Sem número no ERP",
  noSeller: "Sem vendedor",
} as const;

export const filterTexts = {
  customer: "Cliente",
  allCustomers: "Todos os clientes",
  selectedCustomer: "Cliente selecionado",
  customerNote: "O menu mostra os clientes dos pedidos já carregados.",
  seller: "Vendedor",
  allSellers: "Todos os vendedores",
  selectedSeller: "Vendedor selecionado",
  status: "Status",
  allStatuses: "Todos os status",
  clear: "Limpar filtros",
} as const;

export const detailTexts = {
  back: "Voltar aos pedidos",
  loading: "Carregando pedido…",
  loadFailed: "Não foi possível carregar o pedido.",
  unavailable: "Este pedido está indisponível ou você não tem acesso a ele.",
  summary: "Resumo",
  createdAt: "Criado em",
  erpNumber: "Número no ERP",
  total: "Total do pedido",
  savedTotal: "Total salvo no portal",
  totalsDiffer:
    "O total do pedido é o valor aceito pelo ERP, que difere do total salvo no portal.",
  items: "Itens",
  itemsRegion: "Itens do pedido",
  history: "Histórico de status",
  noHistory: "Este pedido ainda não tem histórico de status.",
} as const;

export const orderColumnTitles = [
  "Pedido",
  "Cliente",
  "Criado em",
  "Status",
  "Nº no ERP",
  "Total",
] as const;

export const orderColumnTitlesWithSeller = [
  "Pedido",
  "Cliente",
  "Vendedor",
  "Criado em",
  "Status",
  "Nº no ERP",
  "Total",
] as const;

export const itemColumnTitles = [
  "Código",
  "Produto",
  "Quantidade",
  "Preço unitário",
  "Subtotal",
] as const;

export function orderTitle(shortOrderId: string) {
  return `Pedido ${shortOrderId}`;
}

export function responsible(name: string) {
  return `Responsável: ${name}`;
}

export const failureTexts = {
  noAccess: "Você não tem acesso a esta página",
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
