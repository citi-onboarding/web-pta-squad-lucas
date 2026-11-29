import { useEffect, useId, useRef, useState } from "react";
import type { FormEvent } from "react";

type AdminTokenFormProps = {
  rejected: boolean;
  onSubmit: (token: string) => void;
};

export function AdminTokenForm({ rejected, onSubmit }: AdminTokenFormProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState("");

  // The form is shown again after a rejection, so the field is where to retype.
  useEffect(() => {
    if (rejected) {
      inputRef.current?.focus();
    }
  }, [rejected]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const token = value.trim();

    if (!token) {
      return;
    }

    setValue("");
    onSubmit(token);
  }

  return (
    <form className="mt-6 max-w-md" onSubmit={handleSubmit}>
      {rejected ? (
        <p className="mb-4 text-sm text-red-700 dark:text-red-400" role="alert">
          Token recusado. Informe o token de administrador novamente.
        </p>
      ) : null}
      <label className="block text-sm font-medium" htmlFor={inputId}>
        Token de administrador
      </label>
      <input
        autoComplete="off"
        className="mt-1 block w-full rounded-md border border-zinc-500 bg-transparent px-3 py-2"
        id={inputId}
        ref={inputRef}
        onChange={(event) => setValue(event.target.value)}
        type="password"
        value={value}
      />
      <button
        className="bg-foreground text-background mt-4 rounded-md px-4 py-2 font-medium"
        type="submit"
      >
        Carregar execuções
      </button>
    </form>
  );
}
