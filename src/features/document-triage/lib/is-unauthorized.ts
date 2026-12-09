import { ApiError } from "@/shared/lib/api/errors";

import { DraftItemsError } from "../api/order-draft";

// A refused session is handled by the application, not shown as a message,
// whichever request of the draft opening it came from.
export function isUnauthorized(failure: Error) {
  const error = failure instanceof DraftItemsError ? failure.cause : failure;

  return error instanceof ApiError && error.status === 401;
}
