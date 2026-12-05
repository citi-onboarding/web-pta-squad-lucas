import type { CustomerReader } from "../types/customer";

// A seller only gets their own portfolio, so naming the seller tells nothing.
export function seesSellers(reader: CustomerReader) {
  return reader.role !== "SELLER";
}
