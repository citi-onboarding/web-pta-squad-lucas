import type { CustomerReader } from "../types/customer";

// An explicit list (design D7), so that a role added later sees no seller until
// someone decides it. A seller only gets their own portfolio.
const rolesThatSeeSellers: readonly string[] = ["MANAGER", "FINANCE"];

export function seesSellers(reader: CustomerReader) {
  return rolesThatSeeSellers.includes(reader.role);
}
