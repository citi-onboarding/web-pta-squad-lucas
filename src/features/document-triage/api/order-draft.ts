import { z } from "zod";

import type { ApiClient } from "@/shared/lib/api/create-client";

const ORDERS_PATH = "api/v1/orders";

// Only the field this feature uses of the order answers.
const createdDraftSchema = z.object({ id: z.uuid() });
const savedItemsSchema = z.object({ id: z.string() });

export type DraftItem = { productId: string; quantity: number };

// The draft exists but its items were not saved: the failure names that step,
// and keeps the original error as its cause.
export class DraftItemsError extends Error {
  override readonly cause: Error;

  constructor(cause: Error) {
    super("The draft items could not be saved.");
    this.name = "DraftItemsError";
    this.cause = cause;
  }
}

export function createOrderDraft(
  client: ApiClient,
  body: { draftId: string; customerId: string },
) {
  return client.request(ORDERS_PATH, {
    method: "POST",
    body,
    schema: createdDraftSchema,
  });
}

export function replaceOrderDraftItems(
  client: ApiClient,
  orderId: string,
  items: DraftItem[],
) {
  return client.request(`${ORDERS_PATH}/${encodeURIComponent(orderId)}/items`, {
    method: "PUT",
    body: { items },
    schema: savedItemsSchema,
  });
}

// Creates the draft, then saves the reviewed items when there are any.
export async function openOrderDraft(
  client: ApiClient,
  input: { draftId: string; customerId: string; items: DraftItem[] },
) {
  const { id } = await createOrderDraft(client, {
    draftId: input.draftId,
    customerId: input.customerId,
  });

  if (input.items.length > 0) {
    try {
      await replaceOrderDraftItems(client, id, input.items);
    } catch (error) {
      throw new DraftItemsError(
        error instanceof Error ? error : new Error(String(error)),
      );
    }
  }

  return { id };
}
