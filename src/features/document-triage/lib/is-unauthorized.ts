import { ApiError } from "@/shared/lib/api/errors";

// A refused session is handled by the application, not shown as a message.
export function isUnauthorized(failure: Error) {
  return failure instanceof ApiError && failure.status === 401;
}
