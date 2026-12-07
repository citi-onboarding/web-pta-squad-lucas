import type { ApiClient } from "@/shared/lib/api/create-client";

import { triageResultSchema } from "../types/triage";

export const TRIAGE_PATH = "api/v1/triage";

// Above the server's 60 s limit, so that its 504 arrives first.
const TRIAGE_TIMEOUT_MS = 70_000;

export function triageDocument(client: ApiClient, file: File) {
  const body = new FormData();
  body.append("file", file);

  return client.request(TRIAGE_PATH, {
    method: "POST",
    body,
    schema: triageResultSchema,
    timeoutMs: TRIAGE_TIMEOUT_MS,
  });
}
