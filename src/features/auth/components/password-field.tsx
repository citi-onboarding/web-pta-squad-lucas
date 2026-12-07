import { useId, useState } from "react";
import type { ChangeEventHandler, KeyboardEvent, Ref } from "react";

type PasswordFieldProps = {
  errorId: string | undefined;
  onChange: ChangeEventHandler<HTMLInputElement>;
  ref: Ref<HTMLInputElement>;
};

export function PasswordField({ errorId, onChange, ref }: PasswordFieldProps) {
  const inputId = useId();
  const hintId = useId();
  const [isVisible, setIsVisible] = useState(false);
  const [isCapsLockOn, setIsCapsLockOn] = useState(false);
  const describedBy = [errorId, isCapsLockOn ? hintId : undefined]
    .filter(Boolean)
    .join(" ");

  const checkCapsLock = (event: KeyboardEvent<HTMLInputElement>) => {
    setIsCapsLockOn(event.getModifierState("CapsLock"));
  };

  return (
    <>
      <label htmlFor={inputId}>Senha</label>
      <div className="field">
        <svg aria-hidden="true" className="icon" viewBox="0 0 24 24">
          <rect height="10" rx="2" width="14" x="5" y="10.5" />
          <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
        </svg>
        <input
          aria-describedby={describedBy || undefined}
          aria-invalid={errorId ? true : undefined}
          autoComplete="current-password"
          id={inputId}
          name="password"
          onBlur={() => setIsCapsLockOn(false)}
          onChange={onChange}
          onKeyDown={checkCapsLock}
          onKeyUp={checkCapsLock}
          placeholder="Sua senha"
          ref={ref}
          required
          type={isVisible ? "text" : "password"}
        />
        <button
          aria-label={isVisible ? "Ocultar senha" : "Mostrar senha"}
          aria-pressed={isVisible}
          className="eye"
          onClick={() => setIsVisible((visible) => !visible)}
          type="button"
        >
          {isVisible ? (
            <svg aria-hidden="true" viewBox="0 0 24 24">
              <path d="M3 3l18 18M10.6 5.1A10.6 10.6 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.2M6.6 6.6C3.7 8.4 2 12 2 12s3.6 7 10 7c1.7 0 3.2-.5 4.5-1.2M9.9 9.9a3 3 0 0 0 4.2 4.2" />
            </svg>
          ) : (
            <svg aria-hidden="true" viewBox="0 0 24 24">
              <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          )}
        </button>
      </div>
      <p aria-live="polite" className="caps" id={hintId}>
        {isCapsLockOn ? "Caps Lock ativado" : null}
      </p>
    </>
  );
}
