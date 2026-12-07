import { BrandMark } from "@/features/auth/components/brand-mark";
import { StatePage } from "@/shared/components/state-page";

// A server and its status lights; the amber ones are the part that is off.
function ConnectionIcon() {
  return (
    <svg
      className="text-brand-navy size-11"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.5"
      viewBox="0 0 24 24"
    >
      <rect height="7" rx="1.5" width="18" x="3" y="3" />
      <rect height="7" rx="1.5" width="18" x="3" y="14" />
      <path d="M12 10v4" />
      <path
        className="text-brand-amber"
        d="M7 6.5h.01M7 17.5h.01"
        strokeWidth="2.5"
      />
    </svg>
  );
}

type IdentityFailureProps = {
  onRetry: () => void;
  isRetrying?: boolean;
};

// Shown when the session cannot be checked. It says nothing of the reason and
// never ends the session: a failed check is not an expired one.
export function IdentityFailure({
  onRetry,
  isRetrying = false,
}: IdentityFailureProps) {
  return (
    <StatePage
      action={{
        label: "Tentar novamente",
        onClick: onRetry,
        pending: isRetrying,
      }}
      description="Não conseguimos verificar sua sessão. Tente novamente em alguns instantes."
      icon={<ConnectionIcon />}
      logo={<BrandMark />}
      title="Não foi possível conectar"
    />
  );
}
