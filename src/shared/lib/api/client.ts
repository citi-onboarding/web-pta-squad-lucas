import { env } from "@/shared/lib/env/env";

import { createApiClient, createApiUrl } from "./create-client";
import type { ApiClientConfig } from "./create-client";

type BrowserApiClientConfig = Omit<ApiClientConfig, "baseUrl"> & {
  baseUrl?: string;
};

export function createBrowserApiClient(config: BrowserApiClientConfig = {}) {
  return createApiClient({
    ...config,
    baseUrl: config.baseUrl ?? env.VITE_API_URL,
  });
}

// The address of a path of the API the application talks to.
export function browserApiUrl(
  path: string,
  params?: Parameters<typeof createApiUrl>[2],
) {
  return createApiUrl(env.VITE_API_URL, path, params);
}
