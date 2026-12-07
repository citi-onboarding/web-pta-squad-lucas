import { z } from "zod";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { churnContactSchema, churnRiskListSchema } from "../types/churn-risk";

const path = "api/v1/churn-risk";
const emptyResponse = z.undefined();

export function getChurnRisk(
  client: ApiClient,
  sellerId: string,
  segment: string,
  signal: AbortSignal,
) {
  return client.request(path, {
    schema: churnRiskListSchema,
    signal,
    params: { sellerId: sellerId || undefined, segment: segment || undefined },
  });
}

export async function updateChurnContact(
  client: ApiClient,
  customerCode: string,
  undo: boolean,
) {
  const contactPath = `${path}/${encodeURIComponent(customerCode)}/contacted`;
  if (undo) {
    await client.request(contactPath, {
      method: "DELETE",
      schema: emptyResponse,
    });
    return null;
  }
  return client.request(contactPath, {
    method: "POST",
    schema: churnContactSchema,
  });
}
