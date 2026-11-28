import { useId, useState } from "react";
import type { FormEvent } from "react";

type AdminTokenFormProps = {
  rejected: boolean;
  onSubmit: (token: string) => void;
};

export function AdminTokenForm({ rejected, onSubmit }: AdminTokenFormProps) {
  const inputId = useId();
  const [value, setValue] = useState("");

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
        <p
          className="mb-4 text-sm font-medium text-red-700 dark:text-red-400"
          role="alert"
        >
          Token recusado. Informe o token de administrador novamente.
        </p>
      ) : null}
      <label
        className="block text-sm font-medium text-zinc-800 dark:text-zinc-200"
        htmlFor={inputId}
      >
        Token de administrador
      </label>
      <input
        autoComplete="off"
        className="mt-2 block w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-950 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50"
        id={inputId}
        onChange={(event) => setValue(event.target.value)}
        type="password"
        value={value}
      />
      <button
        className="mt-4 rounded-full bg-zinc-950 px-5 py-2 text-sm font-medium text-white hover:bg-zinc-700 dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-zinc-300"
        type="submit"
      >
        Carregar execuções
      </button>
    </form>
  );
}
