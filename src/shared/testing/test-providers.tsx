import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import type { ReactNode } from "react";

import { ApiClientContext } from "@/shared/lib/api/api-client-context";
import type { ApiClient } from "@/shared/lib/api/create-client";

import { createTestApiClient } from "./test-api-client";

type TestProvidersProps = {
  children: ReactNode;
  client?: ApiClient;
  // Lets a test observe or share the cache; a fresh one is created otherwise.
  queryClient?: QueryClient;
};

export function TestProviders({
  children,
  client,
  queryClient: providedQueryClient,
}: TestProvidersProps) {
  const [ownQueryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: false } } }),
  );
  const queryClient = providedQueryClient ?? ownQueryClient;
  const [defaultClient] = useState(() => createTestApiClient());

  return (
    <QueryClientProvider client={queryClient}>
      <ApiClientContext value={client ?? defaultClient}>
        {children}
      </ApiClientContext>
    </QueryClientProvider>
  );
}
