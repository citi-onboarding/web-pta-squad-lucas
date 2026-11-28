import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import type { ReactNode } from "react";

import { ApiClientContext } from "@/shared/lib/api/api-client-context";
import type { ApiClient } from "@/shared/lib/api/create-client";

import { createTestApiClient } from "./test-api-client";

type TestProvidersProps = {
  children: ReactNode;
  client?: ApiClient;
};

export function TestProviders({ children, client }: TestProvidersProps) {
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: false } } }),
  );
  const [defaultClient] = useState(() => createTestApiClient());

  return (
    <QueryClientProvider client={queryClient}>
      <ApiClientContext value={client ?? defaultClient}>
        {children}
      </ApiClientContext>
    </QueryClientProvider>
  );
}
