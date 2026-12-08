import { Link, useLocation, useNavigate } from "react-router-dom";
import type { ReactNode } from "react";

export function BackLink({
  to,
  children,
}: {
  to: string;
  children: ReactNode;
}) {
  return (
    <Link
      className="text-text-secondary hover:text-brand-navy hover:bg-surface-hover focus-visible:outline-brand-navy -ml-2 inline-flex items-center gap-1.5 self-start rounded-md px-2 py-1 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 motion-reduce:transition-none"
      to={to}
    >
      <svg
        aria-hidden="true"
        className="h-4 w-4"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.75"
        viewBox="0 0 24 24"
      >
        <path d="m12 19-7-7 7-7M19 12H5" />
      </svg>
      {children}
    </Link>
  );
}

const backClass =
  "text-text-secondary hover:text-brand-navy hover:bg-surface-hover focus-visible:outline-brand-navy -ml-2 inline-flex items-center gap-1.5 self-start rounded-md px-2 py-1 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 motion-reduce:transition-none";

// Goes to the screen the person came from. Opened directly, with no earlier
// screen in the app, it goes to the fallback instead of leaving the portal.
export function BackButton({
  fallback,
  children,
}: {
  fallback: string;
  children: ReactNode;
}) {
  const navigate = useNavigate();
  const hasPrevious = useLocation().key !== "default";

  return (
    <button
      className={backClass}
      onClick={() => {
        if (hasPrevious) {
          void navigate(-1);
        } else {
          void navigate(fallback);
        }
      }}
      type="button"
    >
      <svg
        aria-hidden="true"
        className="h-4 w-4"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.75"
        viewBox="0 0 24 24"
      >
        <path d="m12 19-7-7 7-7M19 12H5" />
      </svg>
      {children}
    </button>
  );
}
