import { createBrowserApiClient } from "@/shared/lib/api/client";
import type { ApiClient } from "@/shared/lib/api/create-client";

import { getDemoMode } from "./demo-mode-slot";

let apiClient: ApiClient | undefined;

// Created on first use because the client captures `fetch` when it is built.
export function getApiClient() {
  // A demonstration build answers in memory and never builds the HTTP client.
  apiClient ??=
    getDemoMode()?.createApiClient() ??
    createBrowserApiClient({ credentials: "include" });

  return apiClient;
}
