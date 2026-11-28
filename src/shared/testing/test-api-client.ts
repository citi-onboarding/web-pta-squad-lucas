import { createApiClient } from "@/shared/lib/api/create-client";
import type { ApiClientConfig } from "@/shared/lib/api/create-client";
import { env } from "@/shared/lib/env/env";

export function apiUrl(path: string) {
  return new URL(path, `${env.VITE_API_URL}/`).toString();
}

export function createTestApiClient(config: Partial<ApiClientConfig> = {}) {
  return createApiClient({ baseUrl: env.VITE_API_URL, ...config });
}
