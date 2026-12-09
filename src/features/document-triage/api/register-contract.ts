import type { ApiClient } from "@/shared/lib/api/create-client";

import type { ContractRegistrationBody } from "../types/contract-registration";
import { registeredContractSchema } from "../types/contract-registration";

export const REGISTER_CONTRACT_PATH = "api/v1/contracts";

export function registerContract(
  client: ApiClient,
  body: ContractRegistrationBody,
) {
  return client.request(REGISTER_CONTRACT_PATH, {
    method: "POST",
    body,
    schema: registeredContractSchema,
  });
}
