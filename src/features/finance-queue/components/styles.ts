import { formatCents } from "@/shared/lib/format-cents";

const buttonBase =
  "inline-flex min-h-10 items-center justify-center rounded-md px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy motion-reduce:transition-none disabled:cursor-not-allowed disabled:opacity-60";

export const primaryButton = `${buttonBase} bg-action text-white hover:bg-action-hover`;
export const dangerButton = `${buttonBase} border-danger/40 bg-surface-card text-danger hover:bg-danger-soft min-w-40 border`;
export const outlineButton = `${buttonBase} border border-border-default bg-surface-card text-brand-navy hover:bg-surface-table-head`;

export function amount(cents: number | null) {
  return cents === null ? "indisponível" : formatCents(cents);
}
