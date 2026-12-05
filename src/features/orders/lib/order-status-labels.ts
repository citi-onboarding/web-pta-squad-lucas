import type { OrderStatus } from "../types/tracked-order";

// In the order the status filter offers them.
export const orderStatusLabels: Record<OrderStatus, string> = {
  DRAFT: "Rascunho",
  SENDING: "Enviando",
  SENT_TO_ERP: "Enviado ao ERP",
  SEND_ERROR: "Erro de envio",
  CREDIT_BLOCKED: "Crédito bloqueado",
  AWAITING_FINANCE: "Aguardando financeiro",
  APPROVED: "Aprovado",
  REJECTED: "Recusado",
};
