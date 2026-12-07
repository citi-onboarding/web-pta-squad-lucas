import { useEffect } from "react";

import { isSessionRefusal } from "./failures";

// Reported once per failure so the application checks the session again.
export function useReportSessionRefusal(
  error: Error | null,
  onSessionRefused: () => void,
) {
  useEffect(() => {
    if (isSessionRefusal(error)) {
      onSessionRefused();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [error]);
}
