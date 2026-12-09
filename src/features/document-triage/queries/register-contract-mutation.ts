import { mutationOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { registerContract } from "../api/register-contract";
import type { ContractRegistrationBody } from "../types/contract-registration";

export function registerContractMutationOptions(client: ApiClient) {
  return mutationOptions({
    mutationFn: (body: ContractRegistrationBody) =>
      registerContract(client, body),
    // A write is never repeated on its own: a lost answer would turn into 409.
    retry: false,
    gcTime: 0,
    // An offline browser must fail with a connection message, not wait forever.
    networkMode: "always",
  });
}
