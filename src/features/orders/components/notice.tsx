import type { ReactNode } from "react";

const paths = {
  error: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM12 8v4M12 16h.01",
  success: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM9 12l2 2 4-4",
  info: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM12 16v-4M12 8h.01",
  warning:
    "m21.730 18-8-14a2 2 0 0 0-3.480 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.730-3ZM12 9v4M12 17h.01",
} as const;

const tones = {
  error: ["border-red-200 bg-red-50 text-red-900", "text-danger"],
  success: ["border-green-200 bg-green-50 text-green-900", "text-success"],
  info: [
    "border-border-default bg-surface-table-head text-text-primary",
    "text-brand-navy",
  ],
  warning: ["border-amber-200 bg-amber-50 text-amber-900", "text-warning"],
} as const;

export type Tone = keyof typeof tones;

export function Spinner() {
  return (
    <span
      aria-hidden="true"
      className="inline-block h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none"
    />
  );
}

type NoticeProps = {
  tone: Tone;
  title?: string;
  // Spinner instead of the tone icon, for work in progress.
  busy?: boolean;
  role?: "alert" | "status";
  className?: string;
  // A roomier size, for a message that is the focus of a screen.
  large?: boolean;
  children?: ReactNode;
};

// A message with a semantic icon. The words carry the meaning; color only
// reinforces it.
export function Notice({
  tone,
  title,
  busy = false,
  role,
  className = "",
  large = false,
  children,
}: NoticeProps) {
  const [box, icon] = tones[tone];

  return (
    <div
      className={`flex rounded-lg border ${large ? "gap-4 p-6 text-base" : "gap-3 p-4 text-sm"} ${box} ${className}`}
      role={role ?? (tone === "error" ? "alert" : undefined)}
    >
      <span className={`${large ? "mt-1" : "mt-0.5"} ${icon}`}>
        {busy ? (
          <Spinner />
        ) : (
          <svg
            aria-hidden="true"
            className={large ? "h-5 w-5 shrink-0" : "h-4 w-4 shrink-0"}
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.75"
            viewBox="0 0 24 24"
          >
            <path d={paths[tone]} />
          </svg>
        )}
      </span>
      <div className="min-w-0 space-y-1">
        {title ? <p className="font-semibold">{title}</p> : null}
        {children}
      </div>
    </div>
  );
}
