// Shared looks of the order screens. Amber marks the primary action; navy the
// structure; the focus ring is always navy.
const base =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy motion-reduce:transition-none aria-disabled:cursor-not-allowed aria-disabled:opacity-60 disabled:cursor-not-allowed disabled:opacity-60";

export const primaryButton = `${base} bg-brand-amber text-brand-navy [--color-brand-navy:#0b1633] hover:bg-[#f7b84d] aria-disabled:hover:bg-brand-amber`;
export const navyButton = `${base} bg-action text-white hover:bg-action-hover`;
export const outlineButton = `${base} border border-border-default bg-surface-card text-brand-navy hover:bg-surface-hover`;
// The look of the order list and detail screens (not part of the redesign).
export const button =
  "rounded border border-current px-3 py-1 font-medium disabled:opacity-60";
export const input =
  "rounded border border-zinc-400 bg-transparent px-2 py-1 dark:border-zinc-600";
export const card = "rounded border border-zinc-300 p-3 dark:border-zinc-700";
export const sectionTitle = "mb-2 text-lg font-semibold";
export const muted = "text-sm text-text-secondary";
export const failure = "text-red-800 dark:text-red-300";

// The look of the redesigned draft screens.
export const fieldInput =
  "border-border-default text-text-primary focus-visible:border-focus focus-visible:ring-focus/15 h-9 rounded-md border bg-surface-card px-3 text-sm transition-[border-color,box-shadow] focus-visible:ring-3 focus-visible:outline-none aria-[invalid=true]:border-danger";
export const cell = "px-4 py-3 align-middle";
export const head = "px-4 py-2.5 font-medium";
export const panel =
  "border-border-default overflow-hidden rounded-lg border bg-surface-card";
export const title = "text-brand-navy text-3xl font-semibold tracking-tight";
