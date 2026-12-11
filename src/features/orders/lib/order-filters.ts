import { z } from "zod";

import { orderStatusSchema } from "../types/order";
import type { TrackedOrderFilters } from "../types/tracked-order";

const uuidSchema = z.uuid();

// A value that is not valid is treated as no filter and never sent.
export function toFilters(
  customerId: string | null,
  status: string | null,
  sellerId: string | null = null,
): TrackedOrderFilters {
  const validCustomerId = uuidSchema.safeParse(customerId).data;
  const validSellerId = uuidSchema.safeParse(sellerId).data;
  const validStatus = orderStatusSchema.safeParse(status).data;

  return {
    ...(validCustomerId && { customerId: validCustomerId }),
    ...(validSellerId && { sellerId: validSellerId }),
    ...(validStatus && { status: validStatus }),
  };
}

export function readFilters(params: URLSearchParams) {
  return toFilters(
    params.get("customerId"),
    params.get("status"),
    params.get("sellerId"),
  );
}

export function filterParams({
  customerId,
  sellerId,
  status,
}: TrackedOrderFilters) {
  const params = new URLSearchParams();

  if (customerId) {
    params.set("customerId", customerId);
  }

  if (sellerId) {
    params.set("sellerId", sellerId);
  }

  if (status) {
    params.set("status", status);
  }

  return params;
}
