import type { CustomerStatus } from "../types/customer";

export const statusLabels: Record<CustomerStatus, string> = {
  ACTIVE: "Ativo",
  BLOCKED: "Bloqueado",
  INACTIVE: "Inativo",
  PROSPECT: "Prospecto",
};
