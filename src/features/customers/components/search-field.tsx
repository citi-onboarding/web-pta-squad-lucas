import type { FormEvent } from "react";

import { SEARCH_RULES } from "../lib/search-rules";
import { searchTexts } from "../lib/texts";

type SearchFieldProps = {
  value: string;
  onChange: (value: string) => void;
  // Enter, without waiting for the pause.
  onSubmit: () => void;
};

export function SearchField({ value, onChange, onSubmit }: SearchFieldProps) {
  function submit(event: FormEvent) {
    event.preventDefault();
    onSubmit();
  }

  return (
    <form className="mt-4" onSubmit={submit} role="search">
      <label className="block text-sm font-medium" htmlFor="customer-search">
        {searchTexts.fieldLabel}
      </label>
      <input
        autoComplete="off"
        className="mt-1 w-full rounded border border-zinc-500 bg-white px-3 py-2"
        id="customer-search"
        maxLength={SEARCH_RULES.maxLength}
        onChange={(event) => onChange(event.target.value)}
        type="search"
        value={value}
      />
    </form>
  );
}
