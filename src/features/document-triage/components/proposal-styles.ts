// Warnings stand out with the brand amber border and dark text (design D16).
export const warningBox =
  "border-brand-amber text-foreground rounded-md border-2";

// The focus outline of every control of the contract proposal (design D16).
export const focusRing =
  "focus-visible:outline-foreground focus-visible:outline-2 focus-visible:outline-offset-2";

export const textInput = `mt-1 w-full min-w-0 rounded-md border border-zinc-500 bg-white px-3 py-2 ${focusRing}`;

export const errorBox = "text-danger bg-danger-soft rounded-md px-2 py-1";

export const primaryButton = `bg-foreground text-background rounded-md px-4 py-2 font-medium ${focusRing}`;

export const secondaryButton = `rounded-md border border-zinc-500 px-4 py-2 ${focusRing}`;
