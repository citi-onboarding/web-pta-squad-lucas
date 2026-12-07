import { mutationOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { triageDocument } from "../api/triage-document";

// The result holds customer data, so it leaves the cache with its screen.
export function triageMutationOptions(client: ApiClient) {
  return mutationOptions({
    mutationFn: (file: File) => triageDocument(client, file),
    // Each attempt costs a model run.
    retry: false,
    gcTime: 0,
    // An offline browser must fail with a connection message, not wait forever.
    networkMode: "always",
  });
}
