import { ApiError } from "@/shared/lib/api/errors";

import { formatErpTime } from "./format-erp-time";
import { refreshTexts } from "./texts";

// A refused session is handled as the failure of the card, not as a message.
export function isSessionRefusal(error: Error) {
  return (
    error instanceof ApiError && (error.status === 401 || error.status === 403)
  );
}

// The message of a failed refresh, chosen from the kind of failure only: the
// text of the server is never read. `erpRefreshedAt` is the time of the card on
// screen, which a failed refresh leaves as it was.
export function refreshFailureMessage(
  error: Error,
  erpRefreshedAt: string | null,
) {
  const status = error instanceof ApiError ? error.status : undefined;

  if (status === 502 || status === 503) {
    return erpRefreshedAt
      ? `${refreshTexts.stale} ${formatErpTime(erpRefreshedAt)}`
      : refreshTexts.staleNoTime;
  }

  if (status === 404) {
    return refreshTexts.leftPortfolio;
  }

  return refreshTexts.generic;
}
