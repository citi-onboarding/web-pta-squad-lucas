import { Link } from "react-router-dom";

import { LineIcon } from "@/shared/components/line-icon";
import type { LineIconName } from "@/shared/components/line-icon";

export type PendingItem = {
  label: string;
  icon: LineIconName;
  // The dot beside the label carries the meaning in words too.
  tone: "danger" | "amber" | "navy";
  value: string;
  detail: string;
  // Present only when the figure has a page to open.
  action?:
    { label: string; to: string } | { label: string; onClick: () => void };
};

const dot = {
  danger: "bg-danger",
  amber: "bg-brand-amber",
  navy: "bg-brand-navy",
};

// The link covers the whole cell, so the figure itself is the shortcut.
const link =
  "text-brand-navy mt-2 inline-block text-sm font-medium after:absolute after:inset-0 after:content-[''] focus-visible:after:outline-2";

// Operational pending items on one white surface, split by vertical rules.
export function PendingPanel({ items }: { items: PendingItem[] }) {
  const columns = items.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-3";

  return (
    <section aria-label="Pendências operacionais">
      <dl
        className={`border-border-default divide-border-default bg-surface-card grid grid-cols-1 divide-y overflow-hidden rounded-lg border ${columns} sm:divide-x sm:divide-y-0`}
      >
        {items.map(({ label, icon, tone, value, detail, action }) => (
          <div
            className={`relative min-w-0 px-6 py-5 ${action ? "hover:bg-surface-hover transition-colors motion-reduce:transition-none" : ""}`}
            key={label}
          >
            <dt className="text-text-secondary flex items-center gap-2 text-sm">
              <LineIcon name={icon} />
              {label}
              <span
                aria-hidden="true"
                className={`${dot[tone]} ml-auto size-2 rounded-full`}
              />
            </dt>
            <dd className="text-brand-navy mt-2 text-[32px] leading-10 font-medium tabular-nums">
              {value}
            </dd>
            <dd className="text-text-secondary line-clamp-2 text-xs">
              {detail}
            </dd>
            {action ? (
              <dd>
                {"to" in action ? (
                  <Link className={link} to={action.to}>
                    {action.label} →
                  </Link>
                ) : (
                  <button
                    className={link}
                    onClick={action.onClick}
                    type="button"
                  >
                    {action.label} →
                  </button>
                )}
              </dd>
            ) : null}
          </div>
        ))}
      </dl>
    </section>
  );
}
