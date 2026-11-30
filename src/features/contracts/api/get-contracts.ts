import type { ApiClient } from "@/shared/lib/api/create-client";

import { contractListSchema } from "../types/contract";

export const CONTRACTS_PATH = "api/v1/contracts";

export function getContracts(client: ApiClient) {
  return client.request(CONTRACTS_PATH, { schema: contractListSchema });
}
