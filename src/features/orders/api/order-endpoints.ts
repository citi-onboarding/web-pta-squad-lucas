import type { ApiClient } from "@/shared/lib/api/create-client";

import {
  createdDraftSchema,
  creditCheckSchema,
  draftListSchema,
  draftSchema,
  productListSchema,
} from "../types/order";

const ORDERS_PATH = "api/v1/orders";
const PRODUCTS_PATH = "api/v1/products";

function draftPath(draftId: string) {
  return `${ORDERS_PATH}/${encodeURIComponent(draftId)}`;
}

export function getDrafts(client: ApiClient, customerId: string) {
  return client.request(ORDERS_PATH, {
    params: { customerId, status: "DRAFT" },
    schema: draftListSchema,
  });
}

export function getDraft(client: ApiClient, draftId: string) {
  return client.request(draftPath(draftId), { schema: draftSchema });
}

// Asks for the decision on the current ERP data, not on the synchronized copy.
export function getCreditCheck(client: ApiClient, draftId: string) {
  return client.request(`${draftPath(draftId)}/credit-check`, {
    params: { source: "erp" },
    schema: creditCheckSchema,
  });
}

export function createDraft(
  client: ApiClient,
  body: { draftId: string; customerId: string },
) {
  return client.request(ORDERS_PATH, {
    method: "POST",
    body,
    schema: createdDraftSchema,
  });
}

export function replaceDraftItems(
  client: ApiClient,
  draftId: string,
  items: { productId: string; quantity: number }[],
) {
  return client.request(`${draftPath(draftId)}/items`, {
    method: "PUT",
    body: { items },
    schema: draftSchema,
  });
}

export function searchProducts(client: ApiClient, query: string) {
  return client.request(PRODUCTS_PATH, {
    params: { q: query },
    schema: productListSchema,
  });
}
