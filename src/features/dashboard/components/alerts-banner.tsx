import { Link } from "react-router-dom";

import { LineIcon } from "@/shared/components/line-icon";

export type AlertAction = { label: string; to: string };

type Props = {
  total: number;
  // Each part reads "2 contratos para avisar"; the parts come from real data.
  parts: string[];
  actions: AlertAction[];
};

// Actionable notices, hidden when there is nothing to act on.
export function AlertsBanner({ total, parts, actions }: Props) {
  if (total === 0) return null;

  return (
    <section
      aria-label="Avisos que pedem ação"
      className="border-border-default bg-surface-card animate-results-in mt-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-lg border px-4 py-2.5 motion-reduce:animate-none"
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <LineIcon name="triangleAlert" />
        <p className="text-text-secondary text-sm">
          <span className="text-brand-navy font-medium">
            {total} {total === 1 ? "aviso pede" : "avisos pedem"} ação
          </span>
          {parts.length > 0 ? ` · ${joinParts(parts)}` : null}
        </p>
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        {actions.map(({ label, to }) => (
          <Link
            className="text-brand-navy text-sm font-medium underline-offset-4 hover:underline"
            key={to}
            to={to}
          >
            {label} →
          </Link>
        ))}
      </div>
    </section>
  );
}

function joinParts(parts: string[]) {
  if (parts.length < 2) return parts.join("");
  return `${parts.slice(0, -1).join(", ")} e ${parts[parts.length - 1]}`;
}
