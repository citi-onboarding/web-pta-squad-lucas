import type { Credentials } from "../api/sign-in";

const emailShape = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type ValidationFailure =
  "empty-email" | "malformed-email" | "empty-password";

// Returns only the first failure. The email must already be trimmed.
export function validateCredentials({
  email,
  password,
}: Credentials): ValidationFailure | null {
  if (!email) return "empty-email";
  if (!emailShape.test(email)) return "malformed-email";
  if (!password) return "empty-password";

  return null;
}
