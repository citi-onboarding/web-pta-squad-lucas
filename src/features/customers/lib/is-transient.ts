import { ApiContractError, ApiError } from "@/shared/lib/api/errors";

// Only connection and server failures can succeed when tried again.
export function isTransient(error: Error) {
  if (error instanceof ApiContractError) {
    return false;
  }

  return (
    !(error instanceof ApiError) ||
    error.status >= 500 ||
    error.status === 408 ||
    error.status === 429
  );
}
