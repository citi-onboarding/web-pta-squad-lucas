import { useEffect } from "react";

import { ApiError } from "@/shared/lib/api/errors";

// The HTTP status of a failure. A refused session is also reported, once per
// failure, so that the application checks it again.
export function useFailureStatus(
  error: Error | null,
  onSessionRefused: () => void,
) {
  const status = error instanceof ApiError ? error.status : undefined;

  useEffect(() => {
    if (status === 401 || status === 403) {
      onSessionRefused();
    }
    // Reported once per failure.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [error]);

  return status;
}
