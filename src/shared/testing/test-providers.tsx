import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import type { ReactNode } from "react";

type TestProvidersProps = {
  children: ReactNode;
  // Lets a test observe or share the cache; a fresh one is created otherwise.
  queryClient?: QueryClient;
};

export function TestProviders({
  children,
  queryClient: providedQueryClient,
}: TestProvidersProps) {
  const [ownQueryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: false } } }),
  );

  return (
    <QueryClientProvider client={providedQueryClient ?? ownQueryClient}>
      {children}
    </QueryClientProvider>
  );
}
