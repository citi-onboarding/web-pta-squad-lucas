import type { ApiClient } from "@/shared/lib/api/create-client";

import {
  createdDraftSchema,
  draftListSchema,
  draftSchema,
  productListSchema,
} from "../types/order";
import { forwardResultSchema, submissionSchema } from "../types/submission";
import type { SubmitBody } from "../types/submission";

const ORDERS_PATH = "api/v1/orders";
const PRODUCTS_PATH = "api/v1/products";
// The submission waits for the ERP, beyond the default request timeout.
const SUBMIT_TIMEOUT_MS = 30_000;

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

// Reading the state never starts a submission.
export function getSubmission(client: ApiClient, orderId: string) {
  return client.request(`${draftPath(orderId)}/send`, {
    schema: submissionSchema,
  });
}

export function submitOrder(
  client: ApiClient,
  orderId: string,
  body: SubmitBody,
) {
  return client.request(`${draftPath(orderId)}/send`, {
    method: "POST",
    body,
    schema: submissionSchema,
    timeoutMs: SUBMIT_TIMEOUT_MS,
  });
}

// Asks finance to release a draft blocked for insufficient credit (S3-07).
export function forwardToFinance(
  client: ApiClient,
  orderId: string,
  body: {
    draftRevision: string;
    justification: string;
    priceConfirmationId?: string;
  },
) {
  return client.request(`${draftPath(orderId)}/forward`, {
    method: "POST",
    body,
    schema: forwardResultSchema,
    // The server may check the current credit in the ERP, like a send.
    timeoutMs: SUBMIT_TIMEOUT_MS,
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
