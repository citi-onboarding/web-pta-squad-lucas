import type { ValidationFailure } from "./validate-credentials";

export type SignInField = "email" | "password";

// "request-failed" is any server, contract or connection failure other than
// rejected credentials; the error itself stays in the mutation.
export type SignInFailure = ValidationFailure | "rejected" | "request-failed";

export type SignInFlow =
  | { phase: "idle" }
  | { phase: "busy" }
  | { phase: "error"; kind: SignInFailure };

export type SignInEvent =
  | { type: "submit"; failure: ValidationFailure | null }
  | { type: "fail"; kind: "rejected" | "request-failed" }
  | { type: "edit" };

const invalidFields: Record<SignInFailure, SignInField | null> = {
  "empty-email": "email",
  "malformed-email": "email",
  "empty-password": "password",
  rejected: "password",
  "request-failed": null,
};

export function invalidFieldOf(flow: SignInFlow) {
  return flow.phase === "error" ? invalidFields[flow.kind] : null;
}

// Events that do not apply to the current phase are ignored.
export function signInFlowReducer(
  flow: SignInFlow,
  event: SignInEvent,
): SignInFlow {
  switch (event.type) {
    case "submit":
      if (flow.phase === "busy") return flow;

      return event.failure
        ? { phase: "error", kind: event.failure }
        : { phase: "busy" };
    case "fail":
      return flow.phase === "busy"
        ? { phase: "error", kind: event.kind }
        : flow;
    case "edit":
      return flow.phase === "error" ? { phase: "idle" } : flow;
  }
}
