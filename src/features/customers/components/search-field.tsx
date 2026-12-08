import { useRef } from "react";
import type { FormEvent } from "react";

import { searchInputClass } from "@/shared/components/toolbar-controls";

import { SEARCH_RULES } from "../lib/search-rules";
import { searchTexts } from "../lib/texts";

type SearchFieldProps = {
  value: string;
  onChange: (value: string) => void;
  // Enter, without waiting for the pause.
  onSubmit: () => void;
};

export function SearchField({ value, onChange, onSubmit }: SearchFieldProps) {
  const input = useRef<HTMLInputElement>(null);

  function submit(event: FormEvent) {
    event.preventDefault();
    onSubmit();
  }

  function clear() {
    onChange("");
    input.current?.focus();
  }

  return (
    <form
      className="border-border-default border-b px-4 py-3"
      onSubmit={submit}
      role="search"
    >
      <label className="sr-only" htmlFor="customer-search">
        {searchTexts.fieldLabel}
      </label>
      <div className="relative">
        <svg
          aria-hidden="true"
          className="text-text-muted pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2"
          viewBox="0 0 24 24"
        >
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.3-4.3" />
        </svg>
        <input
          autoComplete="off"
          // Native clear button replaced by ours, so it looks the same everywhere.
          className={`${searchInputClass} h-10 pr-9 [&::-webkit-search-cancel-button]:hidden`}
          id="customer-search"
          maxLength={SEARCH_RULES.maxLength}
          onChange={(event) => onChange(event.target.value)}
          placeholder={searchTexts.placeholder}
          ref={input}
          type="search"
          value={value}
        />
        {value ? (
          <button
            aria-label={searchTexts.clear}
            className="text-text-muted hover:text-brand-navy focus-visible:outline-brand-navy hover:bg-surface-hover absolute top-1/2 right-2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded transition-colors focus-visible:outline-2 motion-reduce:transition-none"
            onClick={clear}
            type="button"
          >
            <svg
              aria-hidden="true"
              className="h-3.5 w-3.5"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeWidth="2"
              viewBox="0 0 24 24"
            >
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        ) : null}
      </div>
    </form>
  );
}
