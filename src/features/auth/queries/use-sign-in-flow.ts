import { useMutation } from "@tanstack/react-query";
import { useEffect, useReducer, useRef } from "react";
import type { ComponentProps } from "react";

import { ApiError } from "@/shared/lib/api/errors";
import { getFailureReason } from "@/shared/lib/get-failure-reason";

import { invalidFieldOf, signInFlowReducer } from "../lib/sign-in-flow";
import type { SignInFailure } from "../lib/sign-in-flow";
import { validateCredentials } from "../lib/validate-credentials";
import type { User } from "../types/user";
import { signInMutationOptions } from "./sign-in-mutation";
import type { Authenticate } from "./sign-in-mutation";

const failureMessages: Record<
  Exclude<SignInFailure, "request-failed">,
  string
> = {
  "empty-email": "Informe seu e-mail corporativo.",
  "malformed-email": "Digite um e-mail válido, como nome@distrilux.com.br.",
  "empty-password": "Informe sua senha.",
  rejected: "E-mail ou senha incorretos. Confira os dados e tente novamente.",
};

type UseSignInFlowOptions = {
  authenticate: Authenticate;
  onAccepted: (user: User) => void;
};

export function useSignInFlow({
  authenticate,
  onAccepted,
}: UseSignInFlowOptions) {
  const { mutate, error } = useMutation(signInMutationOptions(authenticate));
  const [flow, dispatch] = useReducer(signInFlowReducer, { phase: "idle" });
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  let message: string | null = null;

  if (flow.phase === "error") {
    if (flow.kind !== "request-failed") {
      message = failureMessages[flow.kind];
    } else if (error) {
      message = getFailureReason(error);
    }
  }

  // Depends on the whole flow so that a repeated failure takes focus again.
  useEffect(() => {
    const field = invalidFieldOf(flow);

    if (field) {
      (field === "email" ? emailRef : passwordRef).current?.focus();
    }
  }, [flow]);

  const handleSubmit: NonNullable<ComponentProps<"form">["onSubmit"]> = (
    event,
  ) => {
    event.preventDefault();

    if (flow.phase === "busy") return;

    const form = new FormData(event.currentTarget);
    const credentials = {
      email: String(form.get("email")).trim(),
      password: String(form.get("password")),
    };
    const failure = validateCredentials(credentials);

    dispatch({ type: "submit", failure });

    if (failure) return;

    send(credentials);
  };

  const send = (credentials: Parameters<Authenticate>[0]) => {
    mutate(credentials, {
      onSuccess: onAccepted,
      onError: (failed) => {
        const isRejected = failed instanceof ApiError && failed.status === 401;

        if (isRejected && passwordRef.current) {
          passwordRef.current.value = "";
        }

        dispatch({
          type: "fail",
          kind: isRejected ? "rejected" : "request-failed",
        });
      },
    });
  };

  return {
    emailRef,
    passwordRef,
    invalidField: invalidFieldOf(flow),
    isPending: flow.phase === "busy",
    message,
    handleEdit: () => dispatch({ type: "edit" }),
    handleSubmit,
    signInAs(email: string) {
      if (flow.phase === "busy") return;

      dispatch({ type: "submit", failure: null });
      send({ email, password: "" });
    },
  };
}
