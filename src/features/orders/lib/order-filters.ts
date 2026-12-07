import { z } from "zod";

import { orderStatusSchema } from "../types/order";
import type { TrackedOrderFilters } from "../types/tracked-order";

const customerIdSchema = z.uuid();

// A value that is not valid is treated as no filter and never sent.
export function toFilters(
  customerId: string | null,
  status: string | null,
): TrackedOrderFilters {
  const validCustomerId = customerIdSchema.safeParse(customerId).data;
  const validStatus = orderStatusSchema.safeParse(status).data;

  return {
    ...(validCustomerId && { customerId: validCustomerId }),
    ...(validStatus && { status: validStatus }),
  };
}

export function readFilters(params: URLSearchParams) {
  return toFilters(params.get("customerId"), params.get("status"));
}

export function filterParams({ customerId, status }: TrackedOrderFilters) {
  const params = new URLSearchParams();

  if (customerId) {
    params.set("customerId", customerId);
  }

  if (status) {
    params.set("status", status);
  }

  return params;
}
