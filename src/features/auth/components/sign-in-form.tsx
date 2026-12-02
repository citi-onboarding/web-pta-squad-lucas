import { useId } from "react";
import type { ComponentProps, RefObject } from "react";

import type { SignInField } from "../lib/sign-in-flow";
import { FormMessage } from "./form-message";
import { PasswordField } from "./password-field";

type SignInFormProps = {
  defaultEmail: string;
  emailRef: RefObject<HTMLInputElement | null>;
  passwordRef: RefObject<HTMLInputElement | null>;
  invalidField: SignInField | null;
  isPending: boolean;
  message: string | null;
  onEdit: () => void;
  onSubmit: NonNullable<ComponentProps<"form">["onSubmit"]>;
};

export function SignInForm({
  defaultEmail,
  emailRef,
  passwordRef,
  invalidField,
  isPending,
  message,
  onEdit,
  onSubmit,
}: SignInFormProps) {
  const emailId = useId();
  const messageId = useId();

  return (
    <form noValidate onSubmit={onSubmit}>
      <label htmlFor={emailId}>E-mail corporativo</label>
      <div className="field">
        <svg aria-hidden="true" className="icon" viewBox="0 0 24 24">
          <rect height="14" rx="2" width="18" x="3" y="5" />
          <path d="m3.5 6.5 8.5 6.5 8.5-6.5" />
        </svg>
        <input
          aria-describedby={invalidField === "email" ? messageId : undefined}
          aria-invalid={invalidField === "email" ? true : undefined}
          autoComplete="username"
          defaultValue={defaultEmail}
          id={emailId}
          inputMode="email"
          name="email"
          onChange={onEdit}
          placeholder="nome@distrilux.com.br"
          ref={emailRef}
          required
          type="email"
        />
      </div>
      <PasswordField
        errorId={invalidField === "password" ? messageId : undefined}
        onChange={onEdit}
        ref={passwordRef}
      />
      <FormMessage id={messageId} message={message} />
      <button
        aria-busy={isPending}
        className="submit"
        disabled={isPending}
        type="submit"
      >
        <span>{isPending ? "Entrando…" : "Entrar"}</span>
        {isPending ? (
          <span aria-hidden="true" className="spin" />
        ) : (
          <svg aria-hidden="true" className="arrow" viewBox="0 0 24 24">
            <path d="M4 12h15m-5-5 5 5-5 5" />
          </svg>
        )}
      </button>
    </form>
  );
}
