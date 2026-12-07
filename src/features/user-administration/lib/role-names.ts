import type { Role } from "../types/user";

export const roleNames: Record<Role, string> = {
  SELLER: "Vendedor",
  MANAGER: "Gerente",
  FINANCE: "Financeiro",
  ADMIN: "Administrador",
};

// A small icon helps tell the profiles apart; it carries no meaning alone,
// because the name is always written beside it.
export const roleIcons = {
  SELLER: "briefcase",
  MANAGER: "users",
  FINANCE: "wallet",
  ADMIN: "shield",
} as const satisfies Record<Role, string>;
