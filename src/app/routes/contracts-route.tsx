import { ContractsPage } from "@/features/contracts/components/contracts-page";
import { createBrowserApiClient } from "@/shared/lib/api/client";
import type { ApiClient } from "@/shared/lib/api/create-client";

let apiClient: ApiClient | undefined;

// Created on first use because the client captures `fetch` when it is built.
function getApiClient() {
  apiClient ??= createBrowserApiClient();

  return apiClient;
}

export function ContractsRoute() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8">
      <ContractsPage client={getApiClient()} />
    </main>
  );
}
